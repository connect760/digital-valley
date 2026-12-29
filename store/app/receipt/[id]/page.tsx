import QR from "qrcode";
import { order, tenant, db, take, seller } from "../../../lib/db";
import { ensure, ticket, checkoutUrl } from "../../../lib/core";
import { Download } from "./download";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
async function details(id: string, t: string) {
  const r = await order(id, t),
    o = r.org_id;
  const lookup = async (table: string) =>
    take(await db().from(table).select("*").eq("org_id", o).eq("order_id", id));
  const [sessions, shipments, grants, services] = await Promise.all(
    [
      "checkout_sessions",
      "shipments",
      "digital_entitlements",
      "service_fulfillments",
    ].map(lookup),
  );
  return { r, o, s: sessions[0], shipments, grants, services };
}
export default async function Receipt({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ token: string; reported?: string }>;
}) {
  const { id } = await params,
    { token, reported } = await searchParams;
  const { r, o, s, shipments, grants, services } = await details(id, token);
  const p = await seller(o),
    merchant = await tenant();
  const m = take(
    await db()
      .from("org_payment_methods")
      .select("*")
      .eq("org_id", o)
      .eq("id", s.payment_method_id)
      .single(),
  );
  const active =
    m.is_active &&
    r.payment_status === "pending" &&
    Date.parse(s.expires_at) > Date.now() &&
    take(await db().rpc("dv_visible", { o }));
  const qr =
    r.fulfillment === "booth_qr" &&
    r.payment_status === "paid" &&
    !shipments.length
      ? id + ":" + ticket("pickup:" + o + ":" + id, 600)
      : "";
  async function action(f: FormData) {
    "use server";
    const { r, o, s, shipments, grants, services } = await details(id, token);
    const a = f.get("a");
    if (a === "issue") {
      const message = String(f.get("message") || "").trim();
      ensure(message.length > 0 && message.length <= 2000);
      ensure(
        !(
          await db()
            .from("dispute_evidence_bundles")
            .insert({
              org_id: o,
              order_id: id,
              snapshot_json: {
                message,
                order: r,
                reference: s.external_reference,
                shipments,
                grants: grants.map((g) => ({
                  id: g.id,
                  checksum: g.sha256_checksum,
                  count: g.download_count,
                })),
                services,
                submitted: new Date().toISOString(),
              },
            })
        ).error,
      );
      redirect(
        "/receipt/" +
          id +
          "?token=" +
          encodeURIComponent(token) +
          "&reported=1",
      );
    } else if (a === "confirm") {
      take(
        await db()
          .from("service_fulfillments")
          .update({ buyer_confirmed_at: new Date().toISOString() })
          .eq("org_id", o)
          .eq("order_id", id)
          .not("completed_at", "is", null)
          .is("buyer_confirmed_at", null)
          .select()
          .single(),
      );
    } else {
      ensure(
        r.payment_status === "pending" &&
          Date.parse(s.expires_at) > Date.now() &&
          take(await db().rpc("dv_visible", { o })),
      );
      const m = take(
        await db()
          .from("org_payment_methods")
          .select("*")
          .eq("id", s.payment_method_id)
          .eq("org_id", o)
          .eq("is_active", true)
          .single(),
      );
      const go = s.provider_mode === "redirect_link";
      take(
        await db()
          .from("checkout_sessions")
          .update({ status: go ? "redirected" : "awaiting_verification" })
          .eq("order_id", id)
          .eq("org_id", o)
          .in("status", ["pending", "redirected"])
          .select()
          .single(),
      );
      if (go)
        redirect(
          checkoutUrl(m.checkout_url_template, (await tenant()).hosts, {
            order_id: id,
            amount_cents: String(r.total_minor),
            currency: r.currency,
            email: r.email,
          }),
        );
    }
    revalidatePath("/receipt/" + id);
  }
  return (
    <>
      <h1>Order #{r.order_number}</h1>
      <aside>
        Seller of record · <strong>{p.name}</strong>
        <p>
          {p.support_email} · {p.support_hours} · Response within{" "}
          {p.default_sla_hours} hours
        </p>
        <a href={p.returns_policy_url}>Returns and refunds</a> · The merchant
        handles payment and fulfillment.
      </aside>
      <section>
        <h2>
          {r.payment_status} · {r.currency}{" "}
          {r.total_minor /
            10 **
              (new Intl.NumberFormat("en", {
                style: "currency",
                currency: r.currency,
              }).resolvedOptions().maximumFractionDigits ?? 2)}
        </h2>
        {r.items.map((i: { id: string; name: string; qty: number }) => (
          <p key={i.id}>
            {i.qty} × {i.name}
          </p>
        ))}
        <p>
          {r.fulfillment} · {s.status.replaceAll("_", " ")}
        </p>
        <code>{id}</code>
      </section>
      {active && (
        <form action={action}>
          <h2>{m.display_label}</h2>
          {s.provider_mode !== "redirect_link" && (
            <p>
              {m.instructions_json.note} {m.instructions_json.iban}{" "}
              {m.instructions_json.swift}
            </p>
          )}
          {m.instructions_json.qr &&
            /^https:\/\//.test(m.instructions_json.qr) && (
              <a href={m.instructions_json.qr} target="_blank" rel="noreferrer">
                Merchant payment QR
              </a>
            )}
          {s.status !== "awaiting_verification" && (
            <button name="a" value="pay">
              {
                {
                  redirect_link: "Continue to seller checkout",
                  manual_transfer: "I have paid",
                  booth_cod: "Confirm at stall",
                  rfq_invoice: "Request invoice",
                }[s.provider_mode as "redirect_link"]
              }
            </button>
          )}
        </form>
      )}
      {qr && (
        <section>
          Single-use pickup · valid for ten minutes
          <img
            style={{ display: "block" }}
            alt="Pickup QR"
            src={await QR.toDataURL(qr)}
          />
          <code>{qr}</code>
        </section>
      )}
      {shipments.map((x) => (
        <article key={x.id}>
          {x.carrier_code} · {x.status} · {x.tracking_number}{" "}
          {x.tracking_url && <a href={x.tracking_url}>Track parcel</a>}
        </article>
      ))}
      {grants.map((x) => (
        <article key={x.id}>
          <Download id={x.id} order={id} token={token} />
          <p>SHA-256 · {x.sha256_checksum}</p>
        </article>
      ))}
      {services.map((x) => (
        <form action={action} key={x.id}>
          {x.scheduled_start} – {x.scheduled_end}
          <p>
            {x.meeting_or_stall_ref} · {x.deliverable_notes}
          </p>
          {x.completed_at && !x.buyer_confirmed_at && (
            <button name="a" value="confirm">
              Sign off completion
            </button>
          )}
        </form>
      ))}
      <form action={action}>
        <h2>Report issue to merchant</h2>
        {reported && <p>Saved to the merchant’s issue inbox.</p>}
        <textarea aria-label="Issue" name="message" maxLength={2000} required />
        <button name="a" value="issue">
          Submit report
        </button>
      </form>
    </>
  );
}
