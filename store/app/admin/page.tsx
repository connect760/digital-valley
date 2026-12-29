import { staff, db, take } from "../../lib/db";
import { ensure, validate, mac } from "../../lib/core";
import { ship } from "../../lib/hooks";
import { parse } from "csv-parse/sync";
import { revalidatePath } from "next/cache";
import { z } from "zod";
async function manage(f: FormData) {
  "use server";
  const { org, user } = await staff(),
    o = org.org_id;
  const v = (s: string) => String(f.get(s) || "").trim();
  if (v("op") === "revoke") {
    take(
      await db()
        .from("digital_entitlements")
        .update({ revoked_at: new Date().toISOString() })
        .eq("org_id", o)
        .eq("id", v("grantId"))
        .select("id")
        .single(),
    );
  } else if (v("op") === "csv") {
    const file = f.get("csv") as File;
    ensure(file.size < 250000);
    const records = parse(await file.text(), {
      columns: true,
      skip_empty_lines: true,
      bom: true,
    });
    ensure(records.length <= 250);
    for (const row of records) await ship(o, row, user.id);
  } else {
    const k = z.uuid().parse(v("id")),
      r = take(
        await db()
          .from("orders")
          .select("*")
          .eq("org_id", o)
          .eq("id", k)
          .single(),
      );
    const base = { org_id: o, order_id: k };
    switch (v("op")) {
      case "paid":
        ensure(f.has("verified") && v("ref"));
        ensure(
          take(
            await db().rpc("dv_paid", {
              o,
              k,
              r: "staff:" + user.id + ":" + v("ref"),
            }),
          ),
        );
        break;
      case "pickup": {
        ensure(r.fulfillment === "booth_qr");
        const [id, token] = v("qr").split(":");
        ensure(id === k);
        validate("pickup:" + o + ":" + k, token);
        ensure(
          !(
            await db()
              .from("shipments")
              .insert({
                ...base,
                mode: "booth_qr",
                status: "delivered",
                pod_type: "booth_scan",
                merchant_attested_by: user.id,
                pod_hash: mac(process.env.DV_AUDIT_KEY!, token),
                delivered_at: new Date().toISOString(),
              })
          ).error,
        );
        break;
      }
      case "ship":
        await ship(
          o,
          {
            ...base,
            mode: r.fulfillment,
            status: v("status"),
            carrier_code: v("carrier"),
            tracking_url: v("url"),
            tracking_number: v("tracking"),
            sscc_or_parcel_ref: v("sscc"),
          },
          user.id,
        );
        break;
      case "grant": {
        ensure(
          r.items.some((x: { id: string }) => x.id === v("product")) &&
            /^[a-zA-Z0-9_./-]+$/.test(v("ref")) &&
            !v("ref").includes(".."),
        );
        ensure(
          !(
            await db()
              .from("digital_entitlements")
              .insert({
                ...base,
                product_id: v("product"),
                delivery_kind: v("kind"),
                storage_ref: o + "/" + v("ref"),
                sha256_checksum: v("sha"),
                max_downloads: Number(v("cap")),
                expires_at: v("expiry"),
              })
          ).error,
        );
        break;
      }
      case "book":
        ensure(
          !(
            await db()
              .from("service_fulfillments")
              .insert({
                ...base,
                scheduled_start: v("start") + "Z",
                scheduled_end: v("end") + "Z",
                meeting_or_stall_ref: v("location"),
                deliverable_notes: v("notes"),
              })
          ).error,
        );
        break;
      case "complete":
        take(
          await db()
            .from("service_fulfillments")
            .update({
              completed_at: new Date().toISOString(),
              deliverable_notes: v("notes"),
            })
            .eq("org_id", o)
            .eq("order_id", k)
            .is("completed_at", null)
            .select()
            .single(),
        );
        break;
    }
  }
  revalidatePath("/admin");
}
export default async function Admin() {
  const { org } = await staff(),
    o = org.org_id;
  const orders = take(
    await db()
      .from("orders")
      .select("*")
      .eq("org_id", o)
      .order("created_at", { ascending: false })
      .limit(100),
  );
  const grants = take(
    await db()
      .from("digital_entitlements")
      .select("id,order_id,download_count,max_downloads")
      .eq("org_id", o)
      .is("revoked_at", null)
      .limit(100),
  );
  const reports = take(
    await db()
      .from("dispute_evidence_bundles")
      .select("order_id,snapshot_json")
      .eq("org_id", o)
      .order("created_at", { ascending: false })
      .limit(100),
  );
  const sla = (
    await db()
      .from("fulfillment_profiles")
      .select("default_sla_hours")
      .eq("org_id", o)
      .maybeSingle()
  ).data?.default_sla_hours;
  return (
    <>
      <a href="/admin/payments">Payment methods</a> ·{" "}
      <a href="/admin/settings/charter">Merchant charter</a>
      <h1>Merchant operations</h1>
      <form action={manage}>
        <label>
          Bulk shipment CSV · maximum 250 rows
          <input type="file" name="csv" accept=".csv" required />
        </label>
        <button name="op" value="csv">
          Import ASN
        </button>
      </form>
      <h2>Digital access</h2>
      {grants.map((g) => (
        <form action={manage} key={g.id}>
          {g.order_id} · {g.download_count}/{g.max_downloads} grants
          <input type="hidden" name="grantId" value={g.id} />
          <button name="op" value="revoke">
            Revoke
          </button>
        </form>
      ))}
      <h2>Issue inbox</h2>
      {reports.map((r, i) => (
        <aside key={i}>
          {r.order_id} · {r.snapshot_json.message} ·{" "}
          {r.snapshot_json.order.email}
        </aside>
      ))}
      <h2>Recent orders</h2>
      {orders.map((r) => (
        <form key={r.id} action={manage}>
          <input type="hidden" name="id" value={r.id} />
          <small>
            #{r.order_number} · {r.id} · {r.payment_status} ·{" "}
            {sla
              ? Math.ceil(
                  sla - (Date.now() - Date.parse(r.created_at)) / 3600000,
                ) + "h to SLA"
              : ""}
          </small>
          <p>
            {r.email} · {r.address} · {r.fulfillment} · {r.currency}{" "}
            {r.total_minor} minor units
          </p>
          {r.items.map((x: { name: string; qty: number }) => (
            <p key={x.name}>
              {x.qty} × {x.name}
            </p>
          ))}
          {r.payment_status === "pending" ? (
            <>
              <input
                name="ref"
                required
                placeholder="Merchant payment reference"
              />
              <label>
                <input type="checkbox" required name="verified" /> Verified
                receipt in my own account
              </label>
              <button name="op" value="paid">
                Mark paid
              </button>
            </>
          ) : r.payment_status !== "paid" ? null : r.kind === "digital" ? (
            <>
              <select name="product">
                {r.items.map((x: { name: string; id: string }) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
              <select name="kind">
                {[
                  "signed_file",
                  "license_key",
                  "booking_pass",
                  "external_vault",
                ].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
              <input
                name="ref"
                placeholder="Object key within your private prefix"
                required
              />
              <input name="sha" placeholder="SHA-256" required />
              <label>
                Maximum grants
                <input name="cap" type="number" min="1" defaultValue="3" />
              </label>
              <label>
                Expiry (UTC)
                <input type="datetime-local" name="expiry" required />
              </label>
              <button name="op" value="grant">
                Grant access
              </button>
            </>
          ) : r.kind === "service" ? (
            <>
              <label>
                Start UTC
                <input type="datetime-local" name="start" />
              </label>
              <label>
                End UTC
                <input type="datetime-local" name="end" />
              </label>
              <input name="location" placeholder="Meeting or booth" />
              <textarea name="notes" placeholder="Deliverable link or notes" />
              <button name="op" value="book">
                Schedule
              </button>
              <button name="op" value="complete">
                Complete
              </button>
            </>
          ) : r.fulfillment === "booth_qr" ? (
            <>
              <input
                name="qr"
                placeholder="Scan or paste pickup token"
                required
              />
              <button name="op" value="pickup">
                Confirm handover
              </button>
            </>
          ) : (
            <>
              <input name="carrier" placeholder="Carrier" />
              <input name="tracking" placeholder="Tracking reference" />
              <input name="url" placeholder="Tracking URL" />
              <input name="sscc" placeholder="SSCC or parcel reference" />
              <select name="status">
                {[
                  "label_created",
                  "in_transit",
                  "out_for_delivery",
                  "delivered",
                  "exception",
                  "returned",
                ].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
              <button name="op" value="ship">
                Update delivery
              </button>
            </>
          )}
        </form>
      ))}
    </>
  );
}
