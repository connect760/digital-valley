# Digital Valley merchant checkout and DV-X pilot

This Next.js app is a separate deployment root. It uses existing approved Supabase mw_merchants and listed mw_products. The static exhibition and Vite commerce project can continue independently. This pilot has no configured merchants, storage accounts, gateway secrets or live customer orders. Keep production disconnected until merchant and provider acceptance testing.

## Run

Use Node 24, npm ci, npm test and npm run build. Use npm run dev for development. Run the migration under supabase/migrations against an isolated Supabase copy with the existing economy schema. Do not run against an unrelated database with an orders table. The integration suite runs the SQL against PGlite with stub auth, merchant and product tables. It does not connect to a live payment rail.

Server environment

- SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY and SUPABASE_SERVICE_ROLE_KEY. Only server modules read them.
- DV_SIGNING_KEY and DV_AUDIT_KEY must be distinct high-entropy values of at least 32 characters. Configure the reverse proxy to replace X-Real-IP with a trusted value. Exclude receipt URLs, query strings and form bodies from analytics, logs and error recordings.
- AWS_REGION, DV_BUCKET and a workload identity limited to reading the private object prefix. Object paths begin with the organization UUID and a slash. Use immutable keys. A license or pass is delivered as an external file. The checksum is merchant-provided and returned for independent verification. Each grant, including a grant whose network transfer fails, consumes one allowance. Previously issued links remain usable for at most 90 seconds after revocation.
- Webhook keys belong in a managed secret store injected at runtime. Set DV_PAY_NAME or DV_ASN_NAME and store only NAME in the applicable webhook_endpoint_key or asn_webhook_secret_ref column. Use different keys per merchant and endpoint. No provider API keys are collected.

## Provisioning and release

1. Have the responsible merchant and legal reviewer approve the merchant charter text, indemnity clause, effective time and jurisdiction notices. Insert a charter_versions record. The public exhibition charter is separate and non-binding. No legal text has been approved or pre-seeded here.
2. Provision dv_stores using the approved mw_merchants.id as org_id. Verify the merchant’s Planet, physical or virtual unit, legal name, seller identity and support details first. Set slug, planet and verified HTTPS payment hostnames in hosts. Only approve trusted payment endpoints without redirect gadgets. Set the applicable tax_bps for the pilot. This is a flat merchant rate. Multi-jurisdiction tax calculations, duties, shipping rates and stock reservations need merchant integrations before wider rollout.
3. Provision dv_staff for the owner and designated managers. Map each listed product from that merchant to a dv_catalog kind. Prices use integer currency minor units. Use a priced service product for deposits. A cart contains one organization, currency and fulfillment type. For RFQ products provide a numeric estimate or zero. The paid event must match the persisted amount. Renegotiated quotes need a new approved order.
4. Configure DNS and TLS separately per Planet for <store>.<planet>.digitalvalley.space. A single wildcard under digitalvalley.space does not cover two labels. Restrict host forwarding at the deployment edge. Test locally using <store>.<planet>.localhost. Sign in at /login. Save support and charter acceptance under /admin/settings/charter. Use /admin/payments to activate and rank methods, then publish. Under /admin review orders and issues. Staff changes run through server actions that check authenticated tenant membership before using the service role. No client may update payments directly.
5. After verification, link the storefront from the corresponding exhibition catalogue as a verified shop. The booth demo and locally saved choices are not ownership credentials. Test delivery and withdrawal before accepting submissions. No money enters a Digital Valley account.
6. Use a sandbox transaction with each provider. Test the seller’s own settlement account, expiry, receipt lookup, support escalation, cancellation and refund handling. Refunds are handled by the seller at the gateway. No payment can be verified by browser return or an untrusted amount in a URL. For providers without signed callbacks use manual reconciliation. Before public launch add rate limits, monitoring, reconciliation for delayed payments, merchant onboarding verification, recovery of lost receipt links and security review.

## Operations

The receipt URL is a bearer capability for one order valid for 30 days. Staff verify COD payment before issuing a booth handover. A buyer reloads the receipt to obtain a ten-minute QR. Staff scan with a keyboard scanner or paste the token. A unique shipment per order prevents reuse. Bulk CSV rows are applied sequentially, up to 250 rows, so reconcile successful rows before retrying a failed batch. One shipment per order. Example CSV headers

    order_id,mode,carrier_code,tracking_number,tracking_url,sscc_or_parcel_ref,status

Inbound POST /api/webhooks/fulfillment/asn requires X-Store with the provisioned slug. Send the same shipment fields as JSON plus event_id. Optional fields include hs_codes_json, pod_type, pod_url, pod_hash. Do not put proof binaries or raw credentials in these fields. The shipment mode must match the buyer’s order. No outbound carrier booking is implemented.

POST /api/webhooks/payments/[orgSlug] accepts order_id, reference, status "paid", amount_cents and currency. Both endpoints require X-Timestamp (Unix seconds) and X-Signature (lowercase HMAC-SHA256 hex over timestamp, a dot and the exact UTF-8 request body). Use a provider-specific adapter that verifies the original provider signature before emitting this envelope. This is not a native Stripe, PayPal or regional PSP webhook parser. Configure request size limits at ingress.

Customer reports freeze evidence in dispute_evidence_bundles for review by that merchant. The dashboard shows up to 100 recent orders and issues. No external support email is sent. Access logs, legal retention and erasure procedures must be configured by the operator.
