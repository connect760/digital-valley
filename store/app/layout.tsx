import "./style.css";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Digital Valley • Merchant store",
  referrer: "no-referrer",
  robots: { index: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <nav>
          <a href="/">DIGITAL VALLEY</a>
          <span>Independent merchant store</span>
        </nav>
        <main>{children}</main>
      </body>
    </html>
  );
}
