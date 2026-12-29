import test from "node:test";
import assert from "node:assert/strict";
import {
  eligible,
  checkoutUrl,
  mac,
  verify,
  ticket,
  validate,
  type Method,
} from "../lib/core";
test("country, currency, threshold and delivery rules", () => {
  const m = {
    rail_type: "cod_booth",
    is_active: true,
    kyc_attested_at: "yes",
    supported_countries: ["AE"],
    supported_currencies: ["AED"],
    min_order_cents: 50,
    max_order_cents: 500,
  } as Method;
  assert(eligible(m, "physical", "AE", "AED", 50));
  for (const [country, currency, n] of [
    ["US", "AED", 75],
    ["AE", "USD", 75],
    ["AE", "AED", 49],
    ["AE", "AED", 501],
  ] as const)
    assert(!eligible(m, "physical", country, currency, n));
  assert(!eligible(m, "digital", "AE", "AED", 100));
  assert(!eligible(m, "service", "AE", "AED", 100));
  assert(eligible({ ...m, rail_type: "b2b_rfq" }, "service", "AE", "AED", 75));
});
test("exact HTTPS host and escaped parameters", () => {
  const make = (s: string) =>
    checkoutUrl(s, ["shop.example"], { email: "a+b@example.org" });
  assert.equal(
    make("https://shop.example/pay?e={email}"),
    "https://shop.example/pay?e=a%2Bb%40example.org",
  );
  for (const s of [
    "javascript:alert(1)",
    "data:text/html,x",
    "https://shop.example.fake/pay",
    "https://shop.example@fake.com/",
    "https://shop.example/pay?redirect=https://evil.example",
    "https://shop.example/{other}",
  ])
    assert.throws(() => make(s));
});
test("reject mutated, stale and unsigned webhook bodies", () => {
  const key = "h".repeat(32),
    ts = "1740000000",
    now = +ts * 1000,
    sig = mac(key, ts + ".ok");
  assert(verify(key, "ok", ts, sig, now));
  assert(!verify(key, "other", ts, sig, now));
  assert(!verify(key, "ok", ts, sig, now + 300001));
  assert(!verify(key, "ok", ts, "", now));
});
test("receipt and pickup tokens cannot cross purpose, order or expiry", () => {
  process.env.DV_SIGNING_KEY = "d".repeat(32);
  const t = ticket("receipt:a:1");
  validate("receipt:a:1", t);
  for (const scope of ["receipt:b:1", "receipt:a:2", "pickup:a:1"])
    assert.throws(() => validate(scope, t));
  assert.throws(() => validate("x", ticket("x", -1)));
});
