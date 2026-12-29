import { redirect } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { headers, cookies } from "next/headers";
import { ensure, validate } from "./core";
export const db = () =>
  createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
export function take<T>(r: { data: T; error: unknown }): NonNullable<T> {
  ensure(!r.error && r.data != null);
  return r.data!;
}
export async function tenant(slug?: string) {
  const host = (await headers()).get("host")?.split(":")[0].toLowerCase() || "";
  const [store, planet, ...tail] = host.split(".");
  if (!slug)
    ensure(
      tail.join(".") === "digitalvalley.space" ||
        (process.env.NODE_ENV !== "production" &&
          tail.join(".") === "localhost"),
    );
  const org = take(
    await db()
      .from("dv_stores")
      .select("*")
      .eq("slug", slug || store)
      .single(),
  );
  if (!slug) ensure(org.planet === planet);
  return org;
}
export async function staff() {
  const jar = await cookies();
  const client = createServerClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => jar.getAll(),
        setAll: (items) => {
          try {
            items.forEach((x) => jar.set(x.name, x.value, x.options));
          } catch {}
        },
      },
    },
  );
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) redirect("/login");
  const org = await tenant();
  take(
    await db()
      .from("dv_staff")
      .select("role")
      .eq("org_id", org.org_id)
      .eq("user_id", user.id)
      .in("role", ["owner", "manager"])
      .single(),
  );
  return { org, user };
}
export async function charter() {
  return take(
    await db()
      .from("charter_versions")
      .select("*")
      .lte("effective_at", new Date().toISOString())
      .order("effective_at", { ascending: false })
      .limit(1)
      .single(),
  );
}
export async function order(id: string, token: string) {
  const org = await tenant();
  validate("receipt:" + org.org_id + ":" + id, token);
  return take(
    await db()
      .from("orders")
      .select("*")
      .eq("org_id", org.org_id)
      .eq("id", id)
      .single(),
  );
}
export async function seller(id: string) {
  const merchant = take(
    await db()
      .from("mw_merchants")
      .select("name,legal_name")
      .eq("id", id)
      .single(),
  );
  const profile = take(
    await db()
      .from("fulfillment_profiles")
      .select(
        "support_email,support_hours,default_sla_hours,returns_policy_url,customs_disclaimer,supports_digital,supports_physical,supports_services",
      )
      .eq("org_id", id)
      .single(),
  );
  return { ...profile, name: merchant.legal_name || merchant.name };
}
