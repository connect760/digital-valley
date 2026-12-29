import { staff, db, take, charter } from "../../../../lib/db";
import { mac, ensure } from "../../../../lib/core";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
export default async function Page() {
  const { org } = await staff(),
    c = await charter();
  async function save(f: FormData) {
    "use server";
    const { org, user } = await staff(),
      current = await charter(),
      h = await headers();
    ensure(f.get("accept") && current.id === c.id);
    const hash = (t: string) =>
      mac(process.env.DV_AUDIT_KEY!, h.get(t) || "unavailable");
    const org_id = org.org_id;
    const policy = z.url({ protocol: /^https$/ }).parse(f.get("policy"));
    const p = {
      org_id,
      support_email: z.email().parse(f.get("email")),
      support_hours: f.get("hours"),
      returns_policy_url: policy,
      default_sla_hours: Number(f.get("sla")),
      customs_disclaimer: f.get("customs"),
      supports_physical: f.has("physical"),
      supports_digital: f.has("digital"),
      supports_services: f.has("service"),
    };
    ensure(!(await db().from("fulfillment_profiles").upsert(p)).error);
    ensure(
      !(
        await db()
          .from("merchant_charter_acceptances")
          .upsert(
            {
              org_id,
              user_id: user.id,
              charter_version_id: current.id,
              ip_hash: hash("x-real-ip"),
              user_agent_hash: hash("user-agent"),
              indemnity_attested: true,
            },
            {
              onConflict: "org_id,charter_version_id,user_id",
              ignoreDuplicates: true,
            },
          )
      ).error,
    );
    redirect("/admin/payments");
  }
  const p = (
    await db()
      .from("fulfillment_profiles")
      .select("*")
      .eq("org_id", org.org_id)
      .maybeSingle()
  ).data;
  return (
    <>
      <h1>Merchant charter · {c.version}</h1>
      <aside>
        {c.summary}
        <p>
          The merchant is the seller of record and handles payment, delivery,
          customs, support and refunds. Digital Valley provides software and
          does not hold buyer funds.
        </p>
        {Object.entries(c.jurisdiction_notes).map(([k, v]) =>
          v ? (
            <p key={k}>
              {k} · {String(v)}
            </p>
          ) : null,
        )}
      </aside>
      <form action={save}>
        <h2>Customer care</h2>
        <label>
          Support email
          <input
            name="email"
            type="email"
            defaultValue={p?.support_email}
            required
          />
        </label>
        <label>
          Hours with time zone
          <input name="hours" defaultValue={p?.support_hours} required />
        </label>
        <label>
          Response SLA in hours
          <input
            name="sla"
            type="number"
            min="1"
            max="720"
            defaultValue={p?.default_sla_hours || 24}
          />
        </label>
        <label>
          HTTPS return policy
          <input
            type="url"
            name="policy"
            required
            defaultValue={p?.returns_policy_url}
          />
        </label>
        <label>
          Customs and duties notice
          <textarea name="customs" defaultValue={p?.customs_disclaimer} />
        </label>
        {["physical", "digital", "service"].map((k) => (
          <label key={k}>
            <input
              type="checkbox"
              name={k}
              defaultChecked={
                p?.["supports_" + k + (k === "service" ? "s" : "")]
              }
            />{" "}
            {k}
          </label>
        ))}
        <label>
          <input type="checkbox" name="accept" required /> I am authorised to
          accept this charter and its indemnity obligations for {org.slug}.
        </label>
        <button>Accept and save</button>
      </form>
    </>
  );
}
