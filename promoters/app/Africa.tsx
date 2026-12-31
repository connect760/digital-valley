"use client";
import { useState } from "react";
import Link from "next/link";
import atlas from "./atlas.json";
import { offers } from "./offers";
type Code = keyof typeof atlas;
const ids = (Object.keys(atlas) as Code[]).filter((c) => c !== "EH");
const names = new Intl.DisplayNames(["en"], { type: "region" });
const name = (c: Code) =>
  c === "CD"
    ? "DR Congo (Kinshasa)"
    : c === "CG"
      ? "Republic of the Congo (Brazzaville)"
      : names.of(c)!;
const offsets: Partial<Record<Code, [number, number]>> = {
  CG: [9, -14],
  GA: [-4, 8],
  GM: [-43, 0],
  GW: [-55, 4],
  SL: [-44, 6],
  SN: [-37, -5],
  LR: [-31, 15],
  GH: [-5, 32],
  TG: [-37, 61],
  BJ: [9, 58],
  GQ: [-43, 22],
  ST: [-46, 30],
  RW: [-12, -10],
  BI: [-19, 11],
  MW: [30, -16],
  DJ: [44, -3],
  ER: [25, -13],
  SZ: [35, 5],
  LS: [8, 21],
  TN: [13, -15],
  KM: [10, -13],
  MU: [-15, 20],
  CV: [-4, -17],
  SC: [-2, -14],
};
const labels: Partial<Record<Code, string>> = {
  CD: "DR Congo",
  CF: "Central|African Rep.",
  SS: "South|Sudan",
  BF: "Burkina|Faso",
  ST: "São Tomé & Príncipe",
  GQ: "Eq. Guinea",
  SZ: "Eswatini",
  CI: "Côte|d’Ivoire",
  ZA: "South Africa",
  EH: "W. Sahara",
};
const hues = ["#6350df", "#244dd0", "#206bc3", "#6836bf", "#3a3cce", "#126d99"];
function Map({ code, pick }: { code: string; pick: (c: Code) => void }) {
  const [zoom, set] = useState(1);
  const [hover, h] = useState("");
  return (
    <div className="globe">
      <div className="viewport">
        <svg
          viewBox="0 0 846 680"
          style={{
            width: zoom * 100 + "%",
            transform:
              zoom === 1
                ? "perspective(1100px) rotateX(10deg) scale(.953)"
                : "none",
          }}
          aria-label="Africa country selector"
        >
          <defs>
            <radialGradient id="beacon">
              <stop stopColor="white" />
              <stop offset=".18" stopColor="#90ffff" />
              <stop offset="1" stopColor="#21adff" stopOpacity="0" />
            </radialGradient>
            <pattern
              id="grid"
              width="5"
              height="5"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="2" cy="2" r=".7" fill="white" opacity=".24" />
            </pattern>
            {hues.map((v, i) => (
              <linearGradient id={"sea" + i} key={i} x2=".6" y2="1">
                <stop stopColor={v} />
                <stop offset="1" stopColor="#10164c" />
              </linearGradient>
            ))}
            <path
              id="land"
              d={Object.values(atlas)
                .map((a) => a.d)
                .join("")}
            />
          </defs>
          {[300, 332, 372].map((r, i) => (
            <ellipse
              key={r}
              cx="433"
              cy="338"
              rx={r * 1.13}
              ry={r * 0.81}
              transform={"rotate(" + (-26 + i * 26) + " 433 338)"}
              fill="none"
              stroke="#849eff"
              strokeOpacity=".26"
              strokeDasharray={i === 1 ? "3 8" : "none"}
            />
          ))}
          {[16, 13, 10, 7, 4, 2].map((y) => (
            <use
              href="#land"
              key={y}
              y={y}
              fill="#191264"
              stroke="#517aff"
              strokeWidth=".6"
            />
          ))}
          {(["EH", ...ids] as Code[]).map((c, i) => {
            const { x, y, d } = atlas[c],
              on = c === code || hover === c;
            return (
              <g
                key={c}
                onMouseEnter={() => h(c)}
                onMouseLeave={() => h("")}
                onClick={() => c !== "EH" && pick(c)}
                style={{ cursor: c === "EH" ? "default" : "pointer" }}
              >
                <title>{name(c)}</title>
                <path
                  d={d}
                  fill={
                    on
                      ? "#028caa"
                      : c === "EH"
                        ? "#29375a"
                        : "url(#sea" + (i % 6) + ")"
                  }
                  stroke={on ? "white" : "#8ddfff"}
                  strokeWidth={on ? 2 : 1.15}
                  transform={on ? "translate(0 -4)" : ""}
                />
                {["CV", "ST", "MU", "SC", "KM"].includes(c) && (
                  <circle cx={x} cy={y} r="5" fill="#8affff" />
                )}
              </g>
            );
          })}
          <use href="#land" fill="url(#grid)" pointerEvents="none" />
          {(["EH", ...ids] as Code[]).map((c) => {
            const { x, y, n } = atlas[c],
              [dx, dy] = offsets[c] || [0, 0],
              lines = (labels[c] || n).split("|");
            return (
              <g key={c} onClick={() => c !== "EH" && pick(c)} cursor="pointer">
                {dx !== 0 && (
                  <path
                    d={"M" + x + " " + y + "l" + dx + " " + dy}
                    stroke="#91bcff"
                    pointerEvents="none"
                  />
                )}
                {lines.map((line, i) => (
                  <text
                    key={line}
                    x={x + dx}
                    y={y + dy + 4 + 12 * (i - (lines.length - 1) / 2)}
                    textAnchor="middle"
                    fontSize={dx || "GAGNUGCMCI".includes(c) ? 11 : 13}
                    fill={c === code ? "#81fff5" : "white"}
                    stroke="#0b154d"
                    strokeWidth="3"
                    paintOrder="stroke"
                    fontWeight="600"
                  >
                    {line}
                  </text>
                ))}
              </g>
            );
          })}
          {[
            [318, 278],
            [537, 131],
            [477, 569],
            [614, 349],
            [367, 206],
            [465, 373],
            [210, 88],
          ].map(([x, y]) => (
            <circle
              key={x}
              cx={x}
              cy={y}
              r="11"
              fill="url(#beacon)"
              pointerEvents="none"
            />
          ))}
        </svg>
      </div>
      <div className="controls">
        <button
          aria-label="Zoom out"
          disabled={zoom === 1}
          onClick={() => set(zoom - 1)}
        >
          −
        </button>
        <button
          aria-label="Zoom in"
          disabled={zoom === 4}
          onClick={() => set(zoom + 1)}
        >
          +
        </button>
      </div>
      <small>
        {hover ? name(hover as Code) : "Select a country on the map"}
      </small>
    </div>
  );
}
export default function Africa({
  rates,
  initial,
  account,
  label,
}: {
  rates: Record<string, number> | null;
  initial: string;
  account: string;
  label: string;
}) {
  const [code, setCode] = useState<Code | "">(""),
    [lang, setLang] = useState(offers[initial] ? initial : "en");
  const t = offers[lang].split("|"),
    a = code ? atlas[code] : null;
  function pick(c: Code) {
    setCode(c);
    if (c) setLang(atlas[c].l);
    requestAnimationFrame(() =>
      document
        .getElementById("incentives")
        ?.scrollIntoView({ behavior: "smooth" }),
    );
  }
  const countries = (
    <select
      aria-label="Country"
      value={code}
      onChange={(e) => pick(e.target.value as Code)}
    >
      <option value="">{t[10]}</option>
      {[...ids]
        .sort((a, b) => (name(a) < name(b) ? -1 : 1))
        .map((c) => (
          <option value={c} key={c}>
            {name(c)}
          </option>
        ))}
    </select>
  );
  const language = (
    <select
      aria-label="Incentive language"
      value={lang}
      onChange={(e) => setLang(e.target.value)}
    >
      {Object.entries(offers).map(([l, v]) => (
        <option key={l} value={l}>
          {v.split("|")[0]}
        </option>
      ))}
    </select>
  );
  const apply = (
    <Link className="primary" href={"/join" + (code ? "?country=" + code : "")}>
      {t[9]} <span>→</span>
    </Link>
  );
  function money(v: number) {
    return (
      <div className="amount" dir="ltr">
        US${v}{" "}
        {a && (
          <small>
            ≈{" "}
            {new Intl.NumberFormat(lang, { maximumFractionDigits: 2 }).format(
              v * (rates?.[a.m] || a.r),
            )}{" "}
            {a.m}
          </small>
        )}
      </div>
    );
  }
  return (
    <main className="africa">
      <header>
        <b>
          <svg width="38" height="38" viewBox="0 0 40 40">
            <path fill="#51e9ff" d="M0 6H10L23 32H13Z" />
            <path fill="#8577ff" d="M14 6H39L25 33L20 23L25 14H18Z" />
          </svg>
          Digital Valley
        </b>
        <nav>
          <a href="#program">How it works</a>
          <a href="#incentives">Incentives</a>
        </nav>
        <Link className="login" href={account}>
          {label} →
        </Link>
      </header>
      <div className="hero">
        <div className="lead">
          <div className="eyebrow">
            <i /> AFRICA PROMOTER PROGRAM
          </div>
          <h1>
            Become an
            <br />
            <em>
              Academy <br />
              Promoter
            </em>
          </h1>
          <h2>
            <strong>50 promoters</strong> in every African country
          </h2>
          <p>
            Help families in your community discover Digital Valley Academy, an
            online school offering a US curriculum for grades 1–11.
          </p>
          <div className="row">
            {countries}
            {apply}
          </div>
          <a className="more" href="#incentives">
            Explore incentives ↓
          </a>
        </div>
        <Map code={code} pick={pick} />
      </div>
      <section id="incentives" lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
        <div className="bar">
          <h2>{t[1]}</h2>
          <div className="row">
            {countries}
            {language}
          </div>
        </div>
        <div className="cards" aria-live="polite">
          <article>
            <div className="eyebrow">USD / 1</div>
            {money(17)}
            <h3>{t[2]}</h3>
            <p>{t[3]}</p>
          </article>
          <article>
            <div className="eyebrow">3 × US$17</div>
            {money(51)}
            <p>{t[4]}</p>
          </article>
          <article>
            <div className="eyebrow">{t[5]}</div>
            {money(400)}
            <p>{t[6]}</p>
          </article>
        </div>
        <p>{t[7]}</p>
        <p>
          {t[8]}{" "}
          {a && (
            <a href="https://www.exchangerate-api.com/">
              ExchangeRate-API {rates?.[a.m] ? "" : " · 2026-12-31"}
            </a>
          )}
        </p>
        {apply}
      </section>
      <section id="program">
        <h2>How it works</h2>
        <div className="cards">
          {[
            [
              "Learn with a team",
              "Join a team of five. Your supervisor and AI coach help you learn the curriculum and practice answering parents’ questions.",
            ],
            [
              "Talk to families",
              "Local promoters help parents understand online schooling in their own language. Ask permission before following up. Never collect fees or share private details.",
            ],
            [
              "Guide enrollment",
              "Direct families to the official Academy site with your promoter code. Only registrations verified by the Academy count. Review your activity with your supervisor.",
            ],
          ].map(([title, copy]) => (
            <article key={title}>
              <h3>{title}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
        <p>
          Applicants under 18 need consent and supervised training. Local
          eligibility and written terms apply. Enrollments determine earnings.
          There is no guaranteed salary.
        </p>
        <a href="https://digitalvalley.space/academy">
          Visit Digital Valley Academy →
        </a>
      </section>
      <footer>
        Global Institute of People LLC, USA · GIP Rwanda Ltd · Map data by
        Natural Earth
      </footer>
    </main>
  );
}
