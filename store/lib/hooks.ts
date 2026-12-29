import { db, take, tenant } from "./db";
import { ensure, verify } from "./core";
import { z } from "zod";
export const shipment = z.object({
  order_id: z.uuid(),
  mode: z.enum([
    "booth_qr",
    "local_pickup",
    "courier",
    "freight_asn",
    "drop_ship",
  ]),
  carrier_code: z.string().optional(),
  tracking_number: z.string().optional(),
  tracking_url: z
    .url({ protocol: /^https$/ })
    .or(z.literal(""))
    .optional(),
  sscc_or_parcel_ref: z.string().optional(),
  hs_codes_json: z.array(z.string()).optional(),
  status: z.enum([
    "label_created",
    "in_transit",
    "out_for_delivery",
    "delivered",
    "exception",
    "returned",
  ]),
  pod_type: z
    .enum(["photo", "otp", "signature", "booth_scan", "none"])
    .optional(),
  pod_url: z.url({ protocol: /^https$/ }).optional(),
  pod_hash: z.string().optional(),
});
export async function ship(o: string, input: unknown, user?: string) {
  const s = shipment.parse(input);
  ensure(s.mode !== "booth_qr" && s.pod_type !== "booth_scan");
  const order = take(
    await db()
      .from("orders")
      .select("fulfillment")
      .eq("id", s.order_id)
      .eq("org_id", o)
      .single(),
  );
  ensure(order.fulfillment === s.mode);
  ensure(
    !(
      await db()
        .from("shipments")
        .upsert(
          {
            ...s,
            org_id: o,
            merchant_attested_by: user,
            delivered_at:
              s.status === "delivered" ? new Date().toISOString() : null,
          },
          { onConflict: "order_id" },
        )
    ).error,
  );
}
export async function hook(req: Request, slug?: string) {
  try {
    const raw = await req.text();
    ensure(raw.length < 64000);
    const data = JSON.parse(raw);
    const { org_id: o } = await tenant(
      slug || z.string().min(1).parse(req.headers.get("x-store")),
    );
    const k = z.uuid().parse(data.order_id);
    const dbx = db();
    const session = take(
      await dbx
        .from("checkout_sessions")
        .select("*")
        .eq("org_id", o)
        .eq("order_id", k)
        .single(),
    );
    const ref = slug
      ? take(
          await dbx
            .from("org_payment_methods")
            .select("webhook_endpoint_key")
            .eq("org_id", o)
            .eq("id", session.payment_method_id)
            .single(),
        ).webhook_endpoint_key
      : take(
          await dbx
            .from("fulfillment_profiles")
            .select("asn_webhook_secret_ref")
            .eq("org_id", o)
            .single(),
        ).asn_webhook_secret_ref;
    ensure(ref && /^[A-Z0-9_]+$/.test(ref));
    const secret = process.env[(slug ? "DV_PAY_" : "DV_ASN_") + ref];
    ensure(
      secret &&
        verify(
          secret,
          raw,
          req.headers.get("x-timestamp") || "",
          req.headers.get("x-signature") || "",
        ),
    );
    if (slug) {
      const order = take(
        await dbx
          .from("orders")
          .select("*")
          .eq("id", k)
          .eq("org_id", o)
          .single(),
      );
      ensure(
        data.status === "paid" &&
          data.currency === order.currency &&
          data.amount_cents === order.total_minor,
      );
      const r = z.string().min(1).max(180).parse(data.reference);
      ensure(
        (session.status === "paid" && session.external_reference === r) ||
          take(await dbx.rpc("dv_paid", { o, k, r })),
      );
    } else {
      const refId = z.string().min(1).max(150).parse(data.event_id);
      ensure(
        !(
          await dbx
            .from("dv_events")
            .insert({ org_id: o, order_id: k, event: "asn", ref: refId })
        ).error,
      );
      try {
        await ship(o, data);
      } catch (err) {
        await dbx
          .from("dv_events")
          .delete()
          .eq("org_id", o)
          .eq("event", "asn")
          .eq("ref", refId);
        throw err;
      }
    }
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Rejected" }, { status: 400 });
  }
}
