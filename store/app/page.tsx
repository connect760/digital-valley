import { db, take, tenant, charter, seller } from "../lib/db";
import {
  ticket,
  eligible,
  ensure,
  checkoutUrl,
  type Method,
  type Kind,
} from "../lib/core";
import { redirect } from "next/navigation";
import { z } from "zod";
async function list() {
  const org = await tenant(),
    o = org.org_id;
  ensure(take(await db().rpc("dv_visible", { o })));
  const profile = await seller(o);
  const kinds = take(await db().from("dv_catalog").select("*").eq("org_id", o));
  const items = take(
    await db()
      .from("mw_products")
      .select("id,name,description,price_minor,currency,mode")
      .eq("merchant_id", o)
      .eq("status", "listed")
      .eq("is_demo", false),
  );
  return {
    org,
    profile,
    items: items
      .map((x) => ({
        ...x,
        kind: kinds.find((k) => k.product_id === x.id)?.kind as Kind,
      }))
      .filter(
        (x) =>
          x.kind &&
          profile[
            x.kind === "service"
              ? "supports_services"
              : x.kind === "physical"
                ? "supports_physical"
                : "supports_digital"
          ] &&
          Number.isSafeInteger(x.price_minor),
      ),
  };
}
const delivery = {
  physical: ["courier", "local_pickup", "booth_qr", "freight_asn", "drop_ship"],
  digital: ["download"],
  service: ["booking"],
};
const money = (v: number, c: string) => {
  const fmt = new Intl.NumberFormat("en", { style: "currency", currency: c });
  return fmt.format(
    v / 10 ** (fmt.resolvedOptions().maximumFractionDigits ?? 2),
  );
};
async function quote(q: Record<string, string>) {
  const { org, items } = await list();
  const lines = items
    .map((i) => ({
      ...i,
      qty: z.coerce
        .number()
        .int()
        .min(0)
        .max(100)
        .parse(q[i.id] || 0),
    }))
    .filter((i) => i.qty);
  ensure(lines.length);
  const { currency, kind } = lines[0];
  ensure(
    lines.every((i) => i.currency === currency && i.kind === kind) &&
      delivery[kind].includes(q.delivery),
    "Use one currency and fulfillment type per cart",
  );
  const country = z
    .string()
    .regex(/^[A-Z]{2}$/)
    .parse(q.country);
  const subtotal = lines.reduce((n, i) => n + i.qty * i.price_minor, 0),
    tax = Math.round((subtotal * org.tax_bps) / 10000),
    total = subtotal + tax;
  ensure(Number.isSafeInteger(total) && total >= 0);
  const methods = (
    take(
      await db()
        .from("org_payment_methods")
        .select("*")
        .eq("org_id", org.org_id)
        .eq("is_active", true)
        .order("sort_order"),
    ) as Method[]
  )
    .filter(
      (m) =>
        eligible(m, kind, country, currency, total) &&
        (!lines.some((l) => l.mode === "quote") || m.rail_type === "b2b_rfq") &&
        (m.rail_type !== "cod_booth" ||
          ["booth_qr", "local_pickup", "courier"].includes(q.delivery)),
    )
    .sort(
      (a, b) =>
        a.sort_order - b.sort_order ||
        Number(!!b.supported_countries.length) -
          Number(!!a.supported_countries.length),
    );
  return { lines, org, tax, total, currency, kind, methods, country };
}
async function place(f: FormData) {
  "use server";
  const q = Object.fromEntries(f) as Record<string, string>,
    { org, lines, methods, total, currency, tax, kind, country } =
      await quote(q);
  const m = methods.find((x) => x.id === q.method);
  ensure(m && Number(q.total) === total && q.currency === currency);
  const email = z.email().parse(q.email),
    org_id = org.org_id,
    id = crypto.randomUUID();
  const address = ["courier", "freight_asn", "drop_ship"].includes(q.delivery)
    ? z.string().trim().min(6).max(500).parse(q.address)
    : null;
  const mode =
    m.rail_type === "bank_transfer"
      ? "manual_transfer"
      : m.rail_type === "cod_booth"
        ? "booth_cod"
        : m.rail_type === "b2b_rfq"
          ? "rfq_invoice"
          : "redirect_link";
  if (mode === "redirect_link")
    checkoutUrl(m.checkout_url_template!, org.hosts, {
      order_id: id,
      currency,
      email,
      amount_cents: String(total),
    });
  const t = ticket("receipt:" + org_id + ":" + id, 30 * 86400);
  const payload = {
    id,
    org_id,
    items: lines,
    kind,
    currency,
    total_minor: total,
    tax_minor: tax,
    email,
    address,
    fulfillment: q.delivery,
    country,
    charter_version_id: (await charter()).id,
  };
  ensure(!(await db().rpc("dv_place", { payload, method: m.id, mode })).error);
  redirect("/receipt/" + id + "?token=" + encodeURIComponent(t));
}
export default async function Store({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const q = await searchParams,
    { profile, items } = await list();
  const cart = q.step ? await quote(q).catch(() => null) : null;
  return (
    <>
      <small>INDEPENDENT STOREFRONT</small>
      <h1>{profile.name}</h1>
      <aside>
        Seller of record · {profile.name} collects payment and handles delivery
        and returns. {profile.support_email} · {profile.customs_disclaimer}
      </aside>
      {!cart ? (
        <form>
          <h2>1 · Cart and delivery</h2>
          {q.step && (
            <p>
              Choose items with the same currency and product type and a
              matching delivery option.
            </p>
          )}
          <div className="grid">
            {items.map((i) => (
              <article key={i.id}>
                <small>{i.kind}</small>
                <h2>{i.name}</h2>
                {i.description}
                <p>{money(i.price_minor, i.currency)}</p>
                <label>
                  Quantity
                  <input
                    name={i.id}
                    type="number"
                    min="0"
                    max="100"
                    defaultValue="0"
                  />
                </label>
              </article>
            ))}
          </div>
          <label>
            Country code
            <input
              required
              name="country"
              pattern="[A-Z]{2}"
              placeholder="AE"
            />
          </label>
          <label>
            Fulfillment
            <select name="delivery">
              {Object.values(delivery)
                .flat()
                .map((k) => (
                  <option key={k}>{k}</option>
                ))}
            </select>
          </label>
          <button name="step" value="2">
            Review checkout
          </button>
        </form>
      ) : (
        <form action={place}>
          <h2>2 · Review and pay</h2>
          {cart.lines.map((i) => (
            <p key={i.id}>
              {i.qty} × {i.name}
              <input type="hidden" name={i.id} value={i.qty} />
            </p>
          ))}
          <p>
            {q.delivery} · {cart.country} · Tax/VAT{" "}
            {money(cart.tax, cart.currency)}
          </p>
          <h2>{money(cart.total, cart.currency)}</h2>
          {Object.entries({
            country: cart.country,
            delivery: q.delivery,
            total: cart.total,
            currency: cart.currency,
          }).map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
          <label>
            Email
            <input name="email" type="email" required />
          </label>
          {["courier", "freight_asn", "drop_ship"].includes(q.delivery) && (
            <label>
              Delivery address
              <textarea name="address" required />
            </label>
          )}
          {cart.methods.map((m) => (
            <label key={m.id}>
              <input type="radio" name="method" value={m.id} required />{" "}
              {m.display_label} · {m.rail_type.replaceAll("_", " ")}
            </label>
          ))}
          {cart.methods.length ? (
            <button>Create order and continue</button>
          ) : (
            <p>No compatible payment method. Contact the seller.</p>
          )}{" "}
          <a href="/">Edit cart</a>
        </form>
      )}
    </>
  );
}
