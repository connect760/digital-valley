import { currentUser } from "@/lib/auth";
import { pageLocale } from "@/lib/lang";
import { landing } from "@/lib/landing-i18n";
import { DemoBanner } from "@/components/ui";
import { usdRates } from "@/lib/fx";
import Africa from "./Africa";
import "./africa.css";

export default async function Landing() {
  const [u, loc, rates] = await Promise.all([
    currentUser(),
    pageLocale(),
    usdRates(),
  ]);
  return (
    <>
      <DemoBanner />
      <Africa
        rates={rates}
        initial={loc}
        account={u ? (u.promoter ? "/dashboard" : "/manager") : "/login"}
        label={u ? landing[loc].open : landing[loc].signIn}
      />
    </>
  );
}
