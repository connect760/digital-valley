import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
async function login(form: FormData) {
  "use server";
  const jar = await cookies();
  const auth = createServerClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => jar.getAll(),
        setAll: (list) =>
          list.forEach((c) => jar.set(c.name, c.value, c.options)),
      },
    },
  );
  const { error } = await auth.auth.signInWithPassword({
    email: String(form.get("email")),
    password: String(form.get("password")),
  });
  redirect(error ? "/login?retry=1" : "/admin");
}
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ retry?: string }>;
}) {
  return (
    <form action={login}>
      <h1>Merchant sign in</h1>
      {(await searchParams).retry && <p>Sign-in failed. Check your details.</p>}
      <label>
        Email
        <input required type="email" name="email" autoComplete="username" />
      </label>
      <label>
        Password
        <input
          required
          type="password"
          name="password"
          autoComplete="current-password"
        />
      </label>
      <button>Sign in</button>
    </form>
  );
}
