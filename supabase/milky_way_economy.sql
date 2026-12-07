-- Milky Way economic districts (Planet America · Fifth Avenue, Planet Hausa) — proposed schema.
-- STATUS: APPLIED 2026-12-07 as migration milky_way_economy (approved by the project owner). Before it existed the planet pages kept
-- records in the visitor's browser (store.js falls back to localStorage when mw_planets does not exist).
--
-- Principles
--  * Every row is owned by the signed-in member who created it (owner = auth.uid()); row level security
--    lets members read and change only their own records. Public catalogue rows are readable only once
--    a human reviewer has approved them.
--  * No payment data is stored. Orders are purchase *requests* approved by the customer; payment_status
--    stays 'not_collected' until a payment provider is connected (needs the owner's approval, see README).
--  * No platform currency or credits. Prices are in real currencies, set by merchants, in minor units.
--  * Demo records carry is_demo = true and are never mixed into real statistics.
--  * Compliance: compliance_state is set from the charter's sanctions list ('waitlist' | 'screen' | 'clear' | 'unknown').
--    Waitlisted applications are stored but never published.

create table if not exists public.mw_planets (
  id text primary key,                         -- 'america', 'hausa', ...
  name text not null,
  status text not null default 'preview' check (status in ('reserved','consultation','preview','open','paused')),
  capacity_members int not null default 1000,
  created_at timestamptz not null default now()
);
insert into public.mw_planets (id, name) values ('america', 'Planet America'), ('hausa', 'Planet Hausa') on conflict do nothing;

create table if not exists public.mw_merchants (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  planet_id text not null references public.mw_planets(id),
  unit_ref text, name text not null check (length(name) between 2 and 120), legal_name text, registration_no text,
  category text, blurb text check (length(blurb) <= 600), website text, contact_email text, country text,
  compliance_state text not null default 'unknown' check (compliance_state in ('waitlist','screen','clear','unknown')),
  status text not null default 'pending_review' check (status in ('pending_review','waitlisted','approved','rejected','suspended')),
  reviewed_by uuid, reviewed_at timestamptz, is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.mw_products (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  merchant_id uuid not null references public.mw_merchants(id) on delete cascade,
  name text not null, description text, specs jsonb not null default '[]',
  price_minor bigint check (price_minor >= 0), currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  mode text not null default 'quote' check (mode in ('buy','quote')),
  model_ref text,                               -- which 3D model / showcase slot shows it
  status text not null default 'draft' check (status in ('draft','listed','hidden')),
  is_demo boolean not null default false, created_at timestamptz not null default now()
);

create table if not exists public.mw_enquiries (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  product_ref text not null, merchant_ref text not null,
  message text not null check (length(message) between 1 and 1500),
  contact_pref text, status text not null default 'open' check (status in ('open','answered','closed')),
  is_demo boolean not null default false, created_at timestamptz not null default now()
);

create table if not exists public.mw_orders (                -- purchase requests, approved by the customer
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  merchant_ref text not null, items jsonb not null, total_minor bigint not null check (total_minor >= 0),
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  status text not null default 'requested' check (status in ('requested','confirmed','cancelled','fulfilled')),
  payment_status text not null default 'not_collected' check (payment_status in ('not_collected')),  -- widen only when a payment provider is approved
  approved_by_customer_at timestamptz not null,
  is_demo boolean not null default false, created_at timestamptz not null default now()
);

create table if not exists public.mw_professionals (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  planet_id text not null references public.mw_planets(id),
  display_name text not null, profession text not null, skills text[] not null default '{}', languages text[] not null default '{}', country text,
  listed boolean not null default false, consent_at timestamptz not null,
  compliance_state text not null default 'unknown' check (compliance_state in ('waitlist','screen','clear','unknown')),
  status text not null default 'pending_review' check (status in ('pending_review','waitlisted','approved','rejected')),
  is_demo boolean not null default false, created_at timestamptz not null default now()
);

create table if not exists public.mw_projects (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  planet_id text not null references public.mw_planets(id),
  title text not null, sector text, stage text, needs text, summary text check (length(summary) <= 2000),
  status text not null default 'submitted' check (status in ('submitted','published','archived')),
  is_demo boolean not null default false, created_at timestamptz not null default now()
);

create table if not exists public.mw_opportunities (           -- introductions only, never an offer of securities
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  planet_id text not null references public.mw_planets(id),
  title text not null, sector text, ticket_note text, country text, summary text check (length(summary) <= 2000),
  compliance_state text not null default 'unknown' check (compliance_state in ('waitlist','screen','clear','unknown')),
  disclaimer_ack_at timestamptz not null,
  status text not null default 'submitted' check (status in ('submitted','waitlisted','published','archived')),
  is_demo boolean not null default false, created_at timestamptz not null default now()
);

create table if not exists public.mw_requests (               -- council, community and partnership requests
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  planet_id text not null references public.mw_planets(id), kind text not null, payload jsonb not null default '{}',
  compliance_state text not null default 'unknown' check (compliance_state in ('waitlist','screen','clear','unknown')),
  status text not null default 'received' check (status in ('received','waitlisted','in_review','closed')),
  created_at timestamptz not null default now()
);

create table if not exists public.mw_impact_reports (         -- shown publicly only after verification
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  planet_id text not null references public.mw_planets(id),
  project text not null, metric text not null, value numeric not null, period text, evidence_url text, method text,
  status text not null default 'submitted' check (status in ('submitted','verified','rejected')),
  verified_by uuid, verified_at timestamptz, created_at timestamptz not null default now()
);

create table if not exists public.mw_tasks (                   -- tasks saved from AI drafts after the member confirms
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  planet_id text references public.mw_planets(id), title text not null check (length(title) <= 200),
  status text not null default 'open' check (status in ('open','done')), created_at timestamptz not null default now()
);

-- Row level security: members see and write only their own rows; approved catalogue rows are public to signed-in members.
alter table public.mw_planets enable row level security;
create policy mw_planets_read on public.mw_planets for select to anon, authenticated using (true);

do $$ declare t text; begin
  foreach t in array array['mw_merchants','mw_products','mw_enquiries','mw_orders','mw_professionals','mw_projects','mw_opportunities','mw_requests','mw_impact_reports','mw_tasks'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I on public.%I for select to authenticated using (owner = (select auth.uid()))', t || '_own_read', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (owner = (select auth.uid()))', t || '_own_insert', t);
    execute format('grant select, insert on public.%I to authenticated', t);
  end loop;
end $$;

-- Members may update only these fields on their own rows (no self-approval):
create policy mw_orders_cancel on public.mw_orders for update to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()) and status in ('requested','cancelled') and payment_status = 'not_collected');
grant update (status) on public.mw_orders to authenticated;
create policy mw_tasks_update on public.mw_tasks for update to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
grant update (status, title) on public.mw_tasks to authenticated;

-- Public catalogue (read-only, signed-in members), only after human review:
create policy mw_merchants_public on public.mw_merchants for select to authenticated using (status = 'approved');
create policy mw_products_public on public.mw_products for select to authenticated using (status = 'listed' and exists (select 1 from public.mw_merchants m where m.id = merchant_id and m.status = 'approved'));
create policy mw_professionals_public on public.mw_professionals for select to authenticated using (listed and status = 'approved');
create policy mw_projects_public on public.mw_projects for select to authenticated using (status = 'published');
create policy mw_opportunities_public on public.mw_opportunities for select to authenticated using (status = 'published');
create policy mw_impact_public on public.mw_impact_reports for select to authenticated using (status = 'verified');

-- Insert-time guards: members cannot create rows that are already approved/published/verified.
create or replace function public.mw_guard_insert() returns trigger language plpgsql set search_path = public as $$
begin
  if tg_table_name = 'mw_merchants' and new.status not in ('pending_review','waitlisted') then new.status := 'pending_review'; end if;
  if tg_table_name = 'mw_professionals' then new.listed := false; if new.status not in ('pending_review','waitlisted') then new.status := 'pending_review'; end if; end if;
  if tg_table_name in ('mw_projects','mw_opportunities') and new.status not in ('submitted','waitlisted') then new.status := 'submitted'; end if;
  if tg_table_name = 'mw_impact_reports' then new.status := 'submitted'; new.verified_by := null; new.verified_at := null; end if;
  if tg_table_name = 'mw_products' then new.status := 'draft'; end if;
  return new;
end $$;
do $$ declare t text; begin
  foreach t in array array['mw_merchants','mw_professionals','mw_projects','mw_opportunities','mw_impact_reports','mw_products'] loop
    execute format('create trigger %I before insert on public.%I for each row execute function public.mw_guard_insert()', t || '_guard', t);
  end loop;
end $$;
