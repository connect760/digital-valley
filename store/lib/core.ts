import { createHmac, timingSafeEqual } from "node:crypto";
export const rails = [
  "payment_link",
  "hosted_gateway",
  "wallet_express",
  "bnpl_link",
  "bank_transfer",
  "cod_booth",
  "b2b_rfq",
  "custom_url",
] as const;
export type Rail = (typeof rails)[number];
export type Kind = "physical" | "digital" | "service";
export type Method = {
  id: string;
  org_id: string;
  rail_type: Rail;
  provider_name: string;
  display_label: string;
  supported_countries: string[];
  supported_currencies: string[];
  min_order_cents: number;
  max_order_cents: number | null;
  checkout_url_template: string | null;
  instructions_json: Record<string, string>;
  webhook_endpoint_key: string | null;
  is_active: boolean;
  sort_order: number;
  kyc_attested_at: string | null;
};
export type Session = {
  id: string;
  org_id: string;
  order_id: string;
  payment_method_id: string;
  provider_mode:
    | "redirect_link"
    | "manual_transfer"
    | "booth_cod"
    | "rfq_invoice"
    | "webhook_verified";
  external_reference: string | null;
  status:
    | "pending"
    | "redirected"
    | "awaiting_verification"
    | "paid"
    | "failed"
    | "refund_requested";
  expires_at: string;
};
export type Attestation = {
  id: string;
  org_id: string;
  user_id: string;
  policy_version: string;
  accepted_at: string;
};
export type Charter = {
  id: string;
  version: string;
  summary: string;
  effective_at: string;
  jurisdiction_notes: Record<string, string>;
};
export type Acceptance = Omit<Attestation, "policy_version"> & {
  charter_version_id: string;
  ip_hash: string;
  user_agent_hash: string;
  indemnity_attested: boolean;
};
export type Profile = {
  org_id: string;
  supports_physical: boolean;
  supports_digital: boolean;
  supports_services: boolean;
  default_sla_hours: number;
  support_email: string;
  support_hours: string;
  returns_policy_url: string;
  customs_disclaimer: string;
  gs1_prefix_optional?: string;
  asn_webhook_url?: string;
  asn_webhook_secret_ref?: string;
};
type RecordBase = { id: string; org_id: string; order_id: string };
export type Shipment = RecordBase & {
  mode: "booth_qr" | "local_pickup" | "courier" | "freight_asn" | "drop_ship";
  carrier_code: string;
  tracking_number: string;
  tracking_url: string;
  sscc_or_parcel_ref: string;
  hs_codes_json: string[];
  status: string;
  pod_type: string;
  pod_url?: string;
  pod_hash?: string;
  delivered_at?: string;
  merchant_attested_by?: string;
};
export type Entitlement = RecordBase & {
  product_id: string;
  delivery_kind: string;
  storage_ref: string;
  sha256_checksum: string;
  max_downloads: number;
  download_count: number;
  expires_at: string;
  revoked_at?: string;
  delivered_at?: string;
};
export type Booking = RecordBase & {
  scheduled_start: string;
  scheduled_end: string;
  meeting_or_stall_ref: string;
  deliverable_notes: string;
  completed_at?: string;
  buyer_confirmed_at?: string;
};
export type Evidence = RecordBase & {
  snapshot_json: unknown;
  created_at: string;
};
export function ensure(
  value: unknown,
  message = "Request unavailable",
): asserts value {
  if (!value) throw new Error(message);
}
export function eligible(
  m: Method,
  kind: Kind,
  country: string,
  currency: string,
  total: number,
) {
  const rail = m.rail_type;
  return (
    m.is_active &&
    !!m.kyc_attested_at &&
    m.supported_currencies.includes(currency) &&
    (!m.supported_countries.length ||
      m.supported_countries.includes(country)) &&
    total >= m.min_order_cents &&
    (m.max_order_cents == null || total <= m.max_order_cents) &&
    (kind === "physical" ||
      (kind === "digital"
        ? ["hosted_gateway", "payment_link", "wallet_express", "custom_url"]
        : [
            "payment_link",
            "hosted_gateway",
            "bank_transfer",
            "b2b_rfq",
            "custom_url",
          ]
      ).includes(rail))
  );
}
export function checkoutUrl(
  template: string,
  hosts: string[],
  values: Record<string, string>,
) {
  ensure(
    /^https:\/\/[a-z0-9.-]+\//i.test(template) && !/[\\\s#]/.test(template),
  );
  const url = new URL(
    template.replace(/\{([^}]+)\}/g, (_, k) => {
      ensure(Object.hasOwn(values, k));
      return encodeURIComponent(values[k]);
    }),
  );
  ensure(
    hosts.includes(url.hostname) &&
      !url.username &&
      !url.password &&
      !url.port &&
      url.protocol === "https:",
  );
  for (const [key, val] of url.searchParams)
    ensure(
      !/(return|callback|redirect|next|dest|url|continue)/i.test(key) &&
        !/(?:https?:|\/\/|%2f)/i.test(val),
    );
  return url.href;
}
export function mac(secret: string, body: string) {
  ensure(secret?.length >= 32);
  return createHmac("sha256", secret).update(body).digest("hex");
}
export function equal(a: string, b: string) {
  return (
    /^[a-f0-9]{64}$/.test(a) &&
    timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"))
  );
}
export function verify(
  secret: string,
  body: string,
  ts: string,
  sig: string,
  now = Date.now(),
) {
  return (
    /^\d{10}$/.test(ts) &&
    Math.abs(now - Number(ts) * 1000) < 300000 &&
    equal(sig, mac(secret, ts + "." + body))
  );
}
export function ticket(scope: string, ttl = 604800) {
  const exp = String(Math.floor(Date.now() / 1000) + ttl);
  return exp + "." + mac(process.env.DV_SIGNING_KEY!, scope + "." + exp);
}
export function validate(scope: string, t: string) {
  const [exp, sig, ...rest] = t.split(".");
  ensure(
    !rest.length &&
      Number(exp) > Date.now() / 1000 &&
      equal(sig, mac(process.env.DV_SIGNING_KEY!, scope + "." + exp)),
  );
}
