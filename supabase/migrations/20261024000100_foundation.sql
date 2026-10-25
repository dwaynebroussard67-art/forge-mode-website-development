-- WP1 only. Dedicated Forge Mode project; no legacy credentials/data imported.
-- Public clients never access these tables directly: use the authenticated API.
-- Payment state and fulfillment state are separate. All money is integer cents.
create domain public.money_cents as bigint
  check (value >= 0 and value <= 9007199254740991);

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^FM-APP-[A-F0-9]{32}$'),
  name text not null check (length(btrim(name)) between 1 and 120),
  email text not null check (length(email) between 3 and 200),
  phone text, sales_experience text, availability text, why text,
  market text not null, location text, language text not null,
  work_authorization boolean not null check (work_authorization),
  status text not null default 'pending' check (status in ('pending','approved','rejected','onboarded')),
  source text not null default 'forge-mode-careers', notes text,
  training_accessed_at timestamptz, training_access_count integer not null default 0 check (training_access_count >= 0),
  status_updated_at timestamptz, status_updated_by uuid,
  created_at timestamptz not null default now()
);
create table public.staff_profiles (
  id uuid primary key references auth.users(id) on delete restrict,
  username text not null unique check (username ~ '^[a-z0-9][a-z0-9_-]{1,63}$'),
  name text not null, role text not null check (role in ('trainee','rep','admin','staff')),
  active boolean not null default true,
  application_id uuid unique references public.applications(id) on delete restrict,
  approved_at timestamptz, training_completed_at timestamptz, call_scheduled_at timestamptz,
  call_note text, promoted_to_rep_at timestamptz, not_approved_at timestamptz,
  w9_on_file boolean not null default false, w9_recorded_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.applications add constraint applications_status_actor_fk
  foreign key (status_updated_by) references public.staff_profiles(id) on delete restrict;
create table public.orders (
  id text primary key,
  kind text not null check (kind in ('customer','staff')),
  template_id text not null, template_name text not null,
  pages integer not null check (pages between 1 and 1000),
  plan text not null default 'onetime' check (plan = 'onetime'),
  amount_cents public.money_cents not null, build_amount_cents public.money_cents not null,
  currency text not null default 'usd' check (currency = 'usd'),
  discount_code text,
  form jsonb not null check (jsonb_typeof(form) = 'object'),
  features jsonb not null default '[]' check (jsonb_typeof(features) = 'array'),
  payment_status text not null default 'pending' check (payment_status in ('pending','paid','refunded')),
  fulfillment_status text not null default 'not_started' check (fulfillment_status in ('not_started','in_build','delivered')),
  stripe_checkout_session_id text unique,
  manifest_id text, chain_root text, next_step text, paid_via text,
  paid_at timestamptz, paid_by uuid references public.staff_profiles(id) on delete restrict,
  delivered_at timestamptz, refunded_at timestamptz,
  created_at timestamptz not null default now()
);
create table public.leads (
  id text primary key, code text unique, business text not null, city text, industry text,
  privately_owned boolean not null default false, established_5yr boolean not null default false,
  weak_web_presence boolean not null default false, notes text,
  stage text not null default 'researched' check (stage in ('researched','built','called','won','lost')),
  owner_id uuid references public.staff_profiles(id) on delete restrict,
  created_at timestamptz not null default now()
);
create table public.codes (
  code text primary key, kind text not null check (kind in ('discount','staff','lead')),
  discount_percent integer check (discount_percent between 0 and 100),
  note text, active boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.deals (
  id text primary key, lead_id text references public.leads(id) on delete restrict,
  business text not null, kind text not null check (kind in ('template','custom')),
  pages integer check (pages > 0), amount_cents public.money_cents not null,
  commission_base_cents public.money_cents not null, commission_bonus_cents public.money_cents not null default 0,
  commission_total_cents public.money_cents not null,
  rep_id uuid not null references public.staff_profiles(id) on delete restrict,
  status text not null default 'pending' check (status in ('pending','paid','reversed')),
  notes text, closed_at timestamptz, created_at timestamptz not null default now(),
  check (commission_total_cents = commission_base_cents + commission_bonus_cents),
  check (commission_total_cents <= amount_cents)
);
create table public.targets (
  id text primary key, rep_id uuid not null references public.staff_profiles(id) on delete restrict,
  business_name text not null, city text, industry text, notes text,
  contact_info jsonb, research jsonb, spec_storage_path text, pitch_notes text,
  phone text, email text, address text, owner_name text,
  privately_owned boolean not null default false, established boolean not null default false,
  weak_web_presence boolean not null default false,
  build_attempts integer not null default 0 check (build_attempts >= 0),
  build_started_at timestamptz, failed_at timestamptz, last_build_error text,
  source text not null check (source in ('self_sourced','auto','demo')),
  status text not null default 'queued' check (status in ('queued','building','ready','downloaded','sold','declined','no_contact','build_failed')),
  requested_at timestamptz not null default now(), built_at timestamptz, ready_at timestamptz,
  downloaded_at timestamptz, outcome_logged_at timestamptz, outcome_note text
);
create table public.sales (
  id text primary key, target_id text references public.targets(id) on delete restrict,
  order_id text references public.orders(id) on delete restrict,
  rep_id uuid not null references public.staff_profiles(id) on delete restrict,
  co_rep_id uuid references public.staff_profiles(id) on delete restrict,
  business_name text not null, kind text not null check (kind in ('template','custom')),
  amount_cents public.money_cents not null,
  commission_total_cents public.money_cents not null,
  co_commission_total_cents public.money_cents not null default 0,
  status text not null default 'pending' check (status in ('pending','paid','reversed')),
  paid_at timestamptz, paid_by uuid references public.staff_profiles(id) on delete restrict,
  pages integer check (pages > 0), notes text, payment_reference text,
  received_cents public.money_cents, clawback_cents public.money_cents not null default 0,
  co_clawback_cents public.money_cents not null default 0,
  reversal_kind text check (reversal_kind in ('refund','chargeback','void')),
  reversal_reference text unique, reversed_at timestamptz,
  recorded_at timestamptz not null default now(),
  check (co_rep_id is null or co_rep_id <> rep_id),
  check (co_rep_id is not null or co_commission_total_cents = 0),
  check (commission_total_cents + co_commission_total_cents <= amount_cents)
);
create table public.additions (
  id text primary key, sale_id text references public.sales(id) on delete restrict,
  rep_id uuid not null references public.staff_profiles(id) on delete restrict,
  kind text not null check (kind in ('page','feature','custom')),
  description text not null, price_cents public.money_cents, commission_cents public.money_cents,
  payment_status text not null default 'pending' check (payment_status in ('pending','paid','refunded')),
  paid_at timestamptz, notes text, business_name text,
  build_status text not null default 'quoted' check (build_status in ('requested','quoted','approved','building','shipped','cancelled')),
  requested_at timestamptz not null default now(), shipped_at timestamptz,
  check (commission_cents is null or (price_cents is not null and commission_cents <= price_cents))
);
create table public.training_modules (
  id text primary key, day_number integer not null check (day_number between 1 and 60),
  phase text not null, sort_order integer not null, requires_note boolean not null default false,
  title text not null, summary text not null, content text not null,
  created_at timestamptz not null default now()
);
create table public.training_progress (
  user_id uuid not null references public.staff_profiles(id) on delete restrict,
  module_id text not null references public.training_modules(id) on delete restrict,
  note text not null default '', completed_at timestamptz not null default now(),
  primary key (user_id, module_id)
);
create table public.gifts (
  id text primary key, user_id uuid not null unique references public.staff_profiles(id) on delete restrict,
  business_or_project_name text not null, brief jsonb not null default '{}',
  spec_storage_path text,
  status text not null default 'requested' check (status in ('requested','building','ready','failed')),
  requested_at timestamptz not null default now(), built_at timestamptz
);
create table public.pipeline_runs (
  id uuid primary key default gen_random_uuid(), trigger text not null,
  status text not null default 'running' check (status in ('running','completed','failed')),
  built integer not null default 0 check (built >= 0),
  rolled integer not null default 0 check (rolled >= 0),
  recovered integer not null default 0 check (recovered >= 0),
  started_at timestamptz not null default now(), finished_at timestamptz, error text
);
create table public.sentinel (
  id text primary key, site_id text not null,
  requested_by uuid references public.staff_profiles(id) on delete restrict,
  status text not null check (status in ('pending','completed','failed')),
  report jsonb, created_at timestamptz not null default now()
);
create table public.assistant_leads (
  id uuid primary key default gen_random_uuid(), name text, email text, business text,
  message text not null, consent_version text not null, consent_at timestamptz not null,
  status text not null default 'new' check (status in ('new','contacted','closed')),
  created_at timestamptz not null default now()
);
create table public.research_requests (
  id uuid primary key default gen_random_uuid(),
  requested_by uuid not null references public.staff_profiles(id) on delete restrict,
  business_name text not null, request jsonb not null,
  idempotency_key text not null unique,
  status text not null default 'pending' check (status in ('pending','processing','completed','failed')),
  result jsonb, error text, created_at timestamptz not null default now(), completed_at timestamptz
);
create table public.stripe_events (
  id text primary key, event_type text not null,
  -- Future WP4 transaction must commit claim + order update together.
  status text not null default 'pending' check (status in ('pending','processed','failed','ignored')),
  order_id text references public.orders(id) on delete restrict,
  received_at timestamptz not null default now(), processed_at timestamptz, error text
);
create table public.rate_limits (
  bucket text not null, key_hash text not null, window_start timestamptz not null,
  request_count integer not null check (request_count >= 0), expires_at timestamptz not null,
  primary key (bucket, key_hash, window_start), check (expires_at > window_start)
);
create table public.job_queue (
  id uuid primary key default gen_random_uuid(), kind text not null,
  idempotency_key text not null unique, payload jsonb not null default '{}',
  status text not null default 'pending' check (status in ('pending','leased','completed','dead_letter')),
  attempts integer not null default 0, max_attempts integer not null default 3,
  available_at timestamptz not null default now(), lease_token uuid, leased_until timestamptz,
  last_error text, created_at timestamptz not null default now(), completed_at timestamptz,
  check (attempts >= 0 and max_attempts > 0 and attempts <= max_attempts),
  check ((status = 'leased') = (lease_token is not null and leased_until is not null)),
  check (status = 'leased' or (lease_token is null and leased_until is null))
);
create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.staff_profiles(id) on delete restrict,
  action text not null, resource_type text not null, resource_id text not null,
  details jsonb not null default '{}' check (jsonb_typeof(details) = 'object'),
  created_at timestamptz not null default now()
);

-- Queue lookup, record ownership, joins and retention/cleanup paths.
create index applications_queue_idx on public.applications(status, created_at);
create index applications_actor_idx on public.applications(status_updated_by);
create index orders_paid_by_idx on public.orders(paid_by);
create index orders_queue_idx on public.orders(payment_status, fulfillment_status, created_at);
create index leads_owner_idx on public.leads(owner_id);
create index deals_lead_idx on public.deals(lead_id);
create index deals_rep_idx on public.deals(rep_id);
create index targets_rep_idx on public.targets(rep_id, status);
create index sales_target_idx on public.sales(target_id);
create index sales_order_idx on public.sales(order_id);
create index sales_rep_idx on public.sales(rep_id);
create index sales_co_rep_idx on public.sales(co_rep_id);
create index sales_paid_by_idx on public.sales(paid_by);
create index additions_sale_idx on public.additions(sale_id);
create index additions_rep_idx on public.additions(rep_id);
create index training_progress_module_idx on public.training_progress(module_id);
create index sentinel_requester_idx on public.sentinel(requested_by);
create index research_requester_idx on public.research_requests(requested_by);
create index stripe_events_order_idx on public.stripe_events(order_id);
create index rate_limits_expiry_idx on public.rate_limits(expires_at);
create index job_queue_available_idx on public.job_queue(available_at, created_at) where status = 'pending';
create index job_queue_lease_idx on public.job_queue(leased_until) where status = 'leased';
create index audit_actor_idx on public.audit_log(actor_id, created_at);

-- Dedicated service-only database API. No browser role can read or mutate tables,
-- including its own staff profile. WP2/WP3 perform role-scoped reads in code.
revoke create on schema public from public, anon, authenticated, service_role;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
do $$
declare t text;
begin
  foreach t in array array['applications','staff_profiles','orders','leads','codes','deals','targets','sales',
    'additions','training_modules','training_progress','gifts','pipeline_runs','sentinel','assistant_leads',
    'research_requests','stripe_events','rate_limits','job_queue','audit_log']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from public, anon, authenticated, service_role', t);
    execute format('grant select, insert, update, delete on table public.%I to service_role', t);
  end loop;
end $$;
revoke update, delete on public.audit_log from service_role;

-- No UPDATE, DELETE or TRUNCATE path, even through a service-side accident.
create function public.reject_audit_mutation() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'audit_log is append-only' using errcode = '42501';
end $$;
revoke all on function public.reject_audit_mutation() from public, anon, authenticated, service_role;
create trigger audit_log_immutable before update or delete or truncate on public.audit_log
for each statement execute function public.reject_audit_mutation();
