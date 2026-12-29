import test from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
test("tenant isolation, policy gate, payment, download caps, expiry and immutable evidence", async () => {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as $$ select current_setting('dv.uid')::uuid $$;
 create table mw_merchants(id uuid primary key,status text,is_demo boolean);create table mw_products(id uuid primary key);`);
  await db.exec(
    readFileSync("supabase/migrations/202612290001_dvx.sql", "utf8"),
  );
  const [a, b, user, cv, order, method, item, grant] = Array.from(
    { length: 8 },
    () => crypto.randomUUID(),
  );
  await db.exec(`insert into mw_merchants values('${a}','approved',false),('${b}','approved',false);
 insert into auth.users values('${user}');insert into mw_products values('${item}');
 insert into dv_stores(org_id,slug,planet)values('${a}','shop','earth'),('${b}','other','mars');
 insert into dv_staff values('${a}','${user}','manager');
 set dv.uid='${user}';set role authenticated;`);
  assert.equal((await db.query("select * from dv_stores")).rows.length, 1);
  await assert.rejects(
    db.exec("update org_payment_methods set is_active=true"),
  );
  await db.exec("reset role");
  await assert.rejects(db.exec("update dv_stores set published=true"));
  await db.exec(`insert into charter_versions(id,version,summary,effective_at)values('${cv}','1','test',now());
 insert into merchant_charter_acceptances(org_id,user_id,charter_version_id,indemnity_attested)values('${a}','${user}','${cv}',true);
 insert into payment_attestations(org_id,user_id,policy_version)values('${a}','${user}','BYO-1');
 update dv_stores set published=true where org_id='${a}';
 insert into org_payment_methods(id,org_id,rail_type,provider_name,display_label,supported_currencies,is_active,kyc_attested_at)values('${method}','${a}','payment_link','test','test','{USD}',true,now());
 insert into orders(id,org_id,items,kind,fulfillment,email,country,currency,total_minor,tax_minor,charter_version_id)values('${order}','${a}','[]','digital','download','a@example.org','US','USD',100,0,'${cv}');
 insert into checkout_sessions(org_id,order_id,payment_method_id,provider_mode,expires_at)values('${a}','${order}','${method}','redirect_link',now()+interval '1 hour');
 insert into dv_catalog values('${item}','${a}','digital');`);
  const paid = async (o: string) =>
    (await db.query("select dv_paid($1,$2,$3) as ok", [o, order, "ref"]))
      .rows[0];
  assert.deepEqual(await paid(b), { ok: false });
  assert.deepEqual(await paid(a), { ok: true });
  assert.deepEqual(await paid(a), { ok: false });
  await db.exec(`insert into digital_entitlements(id,org_id,order_id,product_id,delivery_kind,storage_ref,sha256_checksum,max_downloads,expires_at) values('${grant}','${a}','${order}','${item}','signed_file','abc',repeat('0',64),1,now()-interval '1 day');
 insert into dispute_evidence_bundles(org_id,order_id,snapshot_json)values('${a}','${order}','{}')`);
  const download = async () =>
    (await db.query("select dv_download($1,$2,$3) as ok", [a, order, grant]))
      .rows[0];
  assert.deepEqual(await download(), { ok: false });
  await db.exec(
    "update digital_entitlements set expires_at=now()+interval '1 day'",
  );
  assert.deepEqual(await download(), { ok: true });
  assert.deepEqual(await download(), { ok: false });
  await assert.rejects(db.exec("delete from dispute_evidence_bundles"));
  await assert.rejects(
    db.exec("update dispute_evidence_bundles set snapshot_json='[]'"),
  );
  await db.exec("set role anon");
  await assert.rejects(
    db.exec("select instructions_json from org_payment_methods"),
  );
  assert.equal(
    (await db.query("select display_label from org_payment_methods")).rows
      .length,
    1,
  );
  await db.close();
});
