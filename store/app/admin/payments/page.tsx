import { staff, db, take } from "../../../lib/db";
import { rails, ensure, checkoutUrl } from "../../../lib/core";
import { z } from "zod";
import { revalidatePath } from "next/cache";
const presets = {
  UAE: ["AE", "AED", "ziina"],
  US: ["US", "USD", "stripe"],
  EU: ["", "EUR", "SEPA"],
  UK: ["GB", "GBP", "local_bank"],
  Global: ["", "USD", "custom"],
};
export default async function Payments({
  searchParams,
}: {
  searchParams: Promise<{ region: string }>;
}) {
  const { org } = await staff();
  const region = (await searchParams).region;
  const [country, currency, provider] =
    presets[
      Object.hasOwn(presets, region)
        ? (region as keyof typeof presets)
        : "Global"
    ];
  const methods = take(
    await db()
      .from("org_payment_methods")
      .select("id,display_label,is_active,sort_order")
      .eq("org_id", org.org_id)
      .order("sort_order"),
  );
  async function change(f: FormData) {
    "use server";
    const { org, user } = await staff(),
      org_id = org.org_id;
    if (f.has("off"))
      take(
        await db()
          .from("org_payment_methods")
          .update({ is_active: false })
          .eq("org_id", org_id)
          .eq("id", f.get("off"))
          .select()
          .single(),
      );
    else if (f.has("publish")) {
      take(
        await db()
          .from("fulfillment_profiles")
          .select("org_id")
          .eq("org_id", org_id)
          .single(),
      );
      take(
        await db()
          .from("dv_stores")
          .update({ published: f.get("publish") === "yes" })
          .eq("org_id", org_id)
          .select()
          .single(),
      );
    } else {
      ensure(f.has("attest"));
      const rail = z.enum(rails).parse(f.get("rail"));
      const value = (k: string) => String(f.get(k) || "").trim();
      const codes = (k: string, n: number) =>
        value(k)
          .toUpperCase()
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
          .map((s) =>
            z
              .string()
              .regex(/^[A-Z]+$/)
              .length(n)
              .parse(s),
          );
      const template = value("link");
      if (value("qr")) checkoutUrl(value("qr"), org.hosts, {});
      if (!["bank_transfer", "cod_booth", "b2b_rfq"].includes(rail))
        checkoutUrl(template, org.hosts, {
          order_id: "1",
          amount_cents: "10",
          currency: "USD",
          email: "buyer@example.org",
        });
      else ensure(value("note"));
      const currencies = codes("currencies", 3);
      ensure(currencies.length);
      ensure(
        !(
          await db()
            .from("payment_attestations")
            .upsert(
              { org_id, user_id: user.id, policy_version: "BYO-1" },
              {
                onConflict: "org_id,user_id,policy_version",
                ignoreDuplicates: true,
              },
            )
        ).error,
      );
      take(
        await db()
          .from("org_payment_methods")
          .insert({
            org_id,
            provider_name: value("provider"),
            rail_type: rail,
            display_label: value("label"),
            supported_countries: codes("countries", 2),
            supported_currencies: currencies,
            min_order_cents: Number(value("min")),
            max_order_cents: value("max") || null,
            sort_order: Number(value("rank")),
            instructions_json: {
              note: value("note"),
              iban: value("iban"),
              swift: value("swift"),
              qr: value("qr"),
            },
            checkout_url_template: template || null,
            is_active: true,
            kyc_attested_at: new Date().toISOString(),
          })
          .select("id")
          .single(),
      );
    }
    revalidatePath("/admin/payments");
  }
  return (
    <>
      <a href="/admin/settings/charter">Charter &amp; support</a> ·{" "}
      <a href="/admin">Fulfillment</a>
      <h1>Payment methods</h1>
      <form action={change}>
        {methods.map((m) => (
          <p key={m.id}>
            {m.sort_order} · {m.display_label}{" "}
            {m.is_active ? (
              <button name="off" value={m.id}>
                Disable
              </button>
            ) : (
              "Disabled"
            )}
          </p>
        ))}
        <button name="publish" value={org.published ? "no" : "yes"}>
          {org.published ? "Unpublish" : "Publish storefront"}
        </button>
      </form>
      <h2>Connect a merchant account</h2>
      {Object.keys(presets).map((r) => (
        <a className="button" key={r} href={"?region=" + r}>
          {r}
        </a>
      ))}
      <form action={change} key={region}>
        <div className="grid">
          <label>
            Payment rail
            <select name="rail">
              {rails.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
          <label>
            Provider
            <input name="provider" defaultValue={provider} required />
          </label>
          <label>
            Buyer label
            <input
              name="label"
              required
              placeholder="Cards, SEPA, ACH or invoice"
            />
          </label>
          <label>
            Country codes · blank for global
            <input name="countries" defaultValue={country} />
          </label>
          <label>
            Currency codes
            <input name="currencies" required defaultValue={currency} />
          </label>
          <label>
            Priority · lowest first
            <input type="number" name="rank" defaultValue={methods.length} />
          </label>
          <label>
            Minimum minor units
            <input type="number" min="0" name="min" />
          </label>
          <label>
            Maximum minor units
            <input type="number" min="0" name="max" />
          </label>
        </div>
        <label>
          Verified HTTPS checkout template
          <input
            name="link"
            placeholder="https://…/pay?order={order_id}&amount={amount_cents}&currency={currency}"
          />
        </label>
        <small>
          Approved hosts · {org.hosts.join(", ") || "None yet"}. Do not enter
          API keys.
        </small>
        <label>
          Bank, booth or invoice instructions
          <textarea name="note" />
        </label>
        {["iban", "swift", "qr"].map((k) => (
          <label key={k}>
            {k.toUpperCase()}
            <input name={k} />
          </label>
        ))}
        <label>
          <input type="checkbox" name="attest" required /> I control this
          payment account. As seller of record I accept KYC, tax, fulfillment
          and refund responsibility under BYO-1.
        </label>
        <button>Activate method</button>
      </form>
    </>
  );
}
