begin;
-- Use existing approved mw_merchants as organizations. Legacy purchase requests remain unchanged.
create table public.charter_versions(
 id uuid primary key default gen_random_uuid(), version text unique not null,summary text not null,
 effective_at timestamptz not null unique,jurisdiction_notes jsonb not null default '{"UAE":"","international":""}');
create table public.dv_stores(
 org_id uuid primary key references public.mw_merchants(id),slug text not null unique check(slug ~ '^[a-z0-9][a-z0-9-]{0,61}$'),
 planet text not null check(planet ~ '^[a-z0-9][a-z0-9-]{0,61}$'),published boolean not null default false,
 hosts text[] not null default '{}', tax_bps int not null default 0 check(tax_bps between 0 and 10000));
create table public.dv_staff(org_id uuid references public.dv_stores,user_id uuid references auth.users,role text not null check(role in ('owner','manager')),primary key(org_id,user_id));
create table public.merchant_charter_acceptances(
 id uuid primary key default gen_random_uuid(), org_id uuid not null references public.dv_stores,user_id uuid not null references auth.users,
 charter_version_id uuid not null references public.charter_versions,accepted_at timestamptz not null default now(),ip_hash text,user_agent_hash text,indemnity_attested boolean not null check(indemnity_attested),
 unique(org_id,charter_version_id,user_id));
create table public.fulfillment_profiles(
 org_id uuid primary key references public.dv_stores,supports_physical boolean not null default false,supports_digital boolean not null default false,supports_services boolean not null default false,
 default_sla_hours int not null check(default_sla_hours between 1 and 720),support_email text not null,support_hours text,returns_policy_url text not null,customs_disclaimer text,
 gs1_prefix_optional text,asn_webhook_url text,asn_webhook_secret_ref text);
create table public.dv_catalog(
 product_id uuid primary key references public.mw_products(id),org_id uuid not null references public.dv_stores,
 kind text not null check(kind in ('physical','digital','service')),unique(org_id,product_id));
create table public.payment_attestations(id uuid primary key default gen_random_uuid(),org_id uuid not null references public.dv_stores,user_id uuid not null references auth.users,policy_version text not null,accepted_at timestamptz not null default now(),unique(org_id,user_id,policy_version));
create table public.org_payment_methods(
 id uuid primary key default gen_random_uuid(),org_id uuid not null references public.dv_stores,
 rail_type text not null check(rail_type in ('payment_link','hosted_gateway','wallet_express','bnpl_link','bank_transfer','cod_booth','b2b_rfq','custom_url')),
 provider_name text not null,display_label text not null,supported_countries text[] not null default '{}',supported_currencies text[] not null,
 min_order_cents bigint not null default 0 check(min_order_cents>=0),max_order_cents bigint check(max_order_cents>=min_order_cents),
 checkout_url_template text,instructions_json jsonb not null default '{}',webhook_endpoint_key text,is_active boolean not null default false,
 sort_order int not null default 0,kyc_attested_at timestamptz,unique(org_id,id),check(not is_active or kyc_attested_at is not null));
create table public.orders(
 id uuid primary key default gen_random_uuid(),org_id uuid not null references public.dv_stores,order_number bigint generated always as identity unique,
 items jsonb not null,kind text not null,fulfillment text not null,address text,email text not null,country text not null,currency text not null,total_minor bigint not null check(total_minor>=0),
 tax_minor bigint not null,created_at timestamptz not null default now(),charter_version_id uuid not null references public.charter_versions,
 payment_status text not null default 'pending' check(payment_status in ('pending','paid','failed','refund_requested')),
 unique(org_id,id));
create table public.checkout_sessions(
 id uuid primary key default gen_random_uuid(),org_id uuid not null,order_id uuid not null unique,payment_method_id uuid not null,
 provider_mode text not null check(provider_mode in ('redirect_link','manual_transfer','booth_cod','rfq_invoice','webhook_verified')),
 external_reference text,status text not null default 'pending' check(status in ('pending','redirected','awaiting_verification','paid','failed','refund_requested')),
 expires_at timestamptz not null,foreign key(org_id,order_id) references public.orders(org_id,id),
 foreign key(org_id,payment_method_id) references public.org_payment_methods(org_id,id),unique(org_id,external_reference));
create table public.shipments(
 id uuid primary key default gen_random_uuid(),org_id uuid not null,order_id uuid not null unique,
 mode text not null check(mode in ('booth_qr','local_pickup','courier','freight_asn','drop_ship')),carrier_code text,tracking_number text,tracking_url text,sscc_or_parcel_ref text,hs_codes_json jsonb,
 status text not null check(status in ('label_created','in_transit','out_for_delivery','delivered','exception','returned')),
 pod_type text not null default 'none' check(pod_type in ('photo','otp','signature','booth_scan','none')),pod_url text,pod_hash text,delivered_at timestamptz,merchant_attested_by uuid references auth.users,
 foreign key(org_id,order_id) references public.orders(org_id,id));
create table public.digital_entitlements(
 id uuid primary key default gen_random_uuid(),org_id uuid not null,order_id uuid not null,product_id uuid not null,
 delivery_kind text not null check(delivery_kind in ('signed_file','license_key','booking_pass','external_vault')),storage_ref text not null,
 sha256_checksum text not null check(sha256_checksum ~ '^[a-f0-9]{64}$'),max_downloads int not null check(max_downloads>0),download_count int not null default 0 check(download_count between 0 and max_downloads),
 expires_at timestamptz not null,revoked_at timestamptz,delivered_at timestamptz,unique(order_id,product_id),
 foreign key(org_id,order_id) references public.orders(org_id,id),foreign key(org_id,product_id) references public.dv_catalog(org_id,product_id));
create table public.service_fulfillments(
 id uuid primary key default gen_random_uuid(),org_id uuid not null,order_id uuid not null unique,scheduled_start timestamptz not null,scheduled_end timestamptz not null,
 meeting_or_stall_ref text,deliverable_notes text,completed_at timestamptz,buyer_confirmed_at timestamptz,check(scheduled_end>scheduled_start),
 foreign key(org_id,order_id) references public.orders(org_id,id));
create table public.dispute_evidence_bundles(
 id uuid primary key default gen_random_uuid(),org_id uuid not null,order_id uuid not null,snapshot_json jsonb not null,created_at timestamptz not null default now(),
 foreign key(org_id,order_id) references public.orders(org_id,id));
create table public.dv_events(org_id uuid not null,order_id uuid not null,event text not null,ref text,created_at timestamptz default now(),unique(org_id,event,ref),foreign key(org_id,order_id) references public.orders(org_id,id));
create function public.dv_frozen() returns trigger language plpgsql set search_path='' as $$begin raise exception 'immutable';end$$;
create trigger frozen before update or delete on public.dispute_evidence_bundles for each row execute function public.dv_frozen();
create function public.dv_current(o uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.merchant_charter_acceptances a join public.mw_merchants m on m.id=a.org_id
 where a.org_id=o and m.status='approved' and not m.is_demo and a.indemnity_attested and a.charter_version_id=(select id from public.charter_versions where effective_at<=now() order by effective_at desc limit 1))
$$;
create function public.dv_gate() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_table_name='dv_stores' then if not new.published then return new; end if; end if;
 if tg_table_name='org_payment_methods' then
   if not new.is_active then return new; end if;
   if not exists(select from public.payment_attestations where org_id=new.org_id and policy_version='BYO-1') then raise exception 'attestation required';end if;
 end if;
 if not public.dv_current(new.org_id) then raise exception 'current charter required';end if;
 if tg_table_name='orders' then
   if not exists(select from public.dv_stores where org_id=new.org_id and published) or new.charter_version_id<>(select id from public.charter_versions where effective_at<=now() order by effective_at desc limit 1) then raise exception 'store unavailable';end if;
 end if;
 if tg_table_name in ('shipments','digital_entitlements','service_fulfillments') then
   if not exists(select from public.orders where id=new.order_id and org_id=new.org_id and payment_status='paid' and kind=case tg_table_name when 'shipments' then 'physical' when 'digital_entitlements' then 'digital' else 'service' end) then raise exception 'ineligible fulfillment';end if;
 end if;
 return new;
end$$;
do $$declare t text;begin
 foreach t in array array['dv_stores','org_payment_methods','orders','shipments','digital_entitlements','service_fulfillments'] loop
 execute format('create trigger gate before insert or update on public.%I for each row execute function public.dv_gate()',t);
 end loop;
 foreach t in array array['charter_versions','dv_stores','dv_staff','dv_catalog','org_payment_methods','orders','checkout_sessions','payment_attestations','merchant_charter_acceptances','fulfillment_profiles','shipments','digital_entitlements','service_fulfillments','dispute_evidence_bundles','dv_events'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant all on public.%I to service_role',t);
 if t='charter_versions' then continue;end if;
 execute format('create index on public.%I(org_id)',t);
 if t='dv_staff' then
 execute 'create policy self on public.dv_staff for select to authenticated using(user_id=(select auth.uid()))';
 else
 execute format('create policy team on public.%I for select to authenticated using(org_id in(select org_id from public.dv_staff where user_id=(select auth.uid())))',t);
 end if;
 if t not in ('org_payment_methods','fulfillment_profiles','digital_entitlements') then execute format('grant select on public.%I to authenticated',t);end if;
 end loop;
end$$;
-- All mutations use checked server routes. Even staff cannot query secret columns.
grant select(org_id,id,display_label,rail_type,provider_name,supported_countries,supported_currencies,min_order_cents,max_order_cents,is_active,sort_order) on public.org_payment_methods to anon,authenticated;
create function public.dv_visible(o uuid) returns boolean language sql stable security definer set search_path='' as $$
 select public.dv_current(o) and exists(select from public.dv_stores where org_id=o and published)
$$;
create policy visible on public.org_payment_methods for select to anon,authenticated using(is_active and public.dv_visible(org_id));
create function public.dv_paid(o uuid,k uuid,r text) returns boolean language plpgsql set search_path='' as $$
begin
 update public.checkout_sessions set status='paid',external_reference=r where org_id=o and order_id=k and status in ('pending','redirected','awaiting_verification') and expires_at>now();
 if not found then return false;end if;
 update public.orders set payment_status='paid' where org_id=o and id=k and payment_status='pending';
 if not found then raise exception 'state conflict';end if;
 insert into public.dv_events values(o,k,'paid',r,now());return true;
end$$;
create function public.dv_download(o uuid,k uuid,e uuid) returns boolean language plpgsql set search_path='' as $$
begin
 update public.digital_entitlements set download_count=download_count+1,delivered_at=coalesce(delivered_at,now())
 where org_id=o and order_id=k and id=e and revoked_at is null and expires_at>now() and download_count<max_downloads;
 if not found then return false;end if;
 insert into public.dv_events values(o,k,'download',null,now());return true;
end$$;
revoke execute on function public.dv_paid(uuid,uuid,text),public.dv_download(uuid,uuid,uuid),public.dv_current(uuid) from public,anon,authenticated;
grant execute on function public.dv_paid(uuid,uuid,text),public.dv_download(uuid,uuid,uuid),public.dv_current(uuid) to service_role;
create function public.dv_place(payload jsonb,method uuid,mode text) returns void language plpgsql set search_path='' as $$
declare k uuid:=(payload->>'id')::uuid;o uuid:=(payload->>'org_id')::uuid;
begin
 perform 1 from public.org_payment_methods where org_id=o and id=method and is_active for share;
 if not found then raise exception 'method disabled';end if;
 insert into public.orders(id,org_id,items,kind,fulfillment,address,email,country,currency,total_minor,tax_minor,charter_version_id)
 values(k,o,payload->'items',payload->>'kind',payload->>'fulfillment',payload->>'address',payload->>'email',payload->>'country',payload->>'currency',(payload->>'total_minor')::bigint,(payload->>'tax_minor')::bigint,(payload->>'charter_version_id')::uuid);
 insert into public.checkout_sessions(org_id,order_id,payment_method_id,provider_mode,expires_at)values(o,k,method,mode,now()+interval '7 days');
end$$;
revoke execute on function public.dv_place(jsonb,uuid,text) from public,anon,authenticated;
grant execute on function public.dv_place(jsonb,uuid,text) to service_role;
commit;
