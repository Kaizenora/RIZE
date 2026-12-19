-- Reviewzy v3 — Complete PostgreSQL Schema for Supabase
-- Run this in Supabase SQL Editor, then run supabase/seed.sql

create extension if not exists pgcrypto;

-- 1. Enums
do $$ begin
  create type business_status as enum ('draft', 'active', 'paused', 'expired', 'deleted');
exception when duplicate_object then null; end $$;

do $$ begin
  create type reply_state as enum ('none', 'suggested', 'edited', 'copied', 'posted', 'dismissed', 'flagged');
exception when duplicate_object then null; end $$;

do $$ begin
  create type review_source as enum ('qr_flow', 'manual', 'google_api');
exception when duplicate_object then null; end $$;

do $$ begin
  create type feedback_status as enum ('unseen', 'seen');
exception when duplicate_object then null; end $$;

do $$ begin
  create type subscription_status as enum ('trialing', 'active', 'expiring', 'expired', 'canceled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type plan_interval as enum ('monthly', 'yearly');
exception when duplicate_object then null; end $$;

do $$ begin
  create type referral_status as enum ('pending', 'converted', 'void');
exception when duplicate_object then null; end $$;

do $$ begin
  create type credit_kind as enum ('earned', 'redeemed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type ai_kind as enum ('review_draft', 'reply_draft');
exception when duplicate_object then null; end $$;

-- 2. Core Tables
create table if not exists businesses (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  owner_name text not null,
  contact_email text not null,
  contact_phone text,
  city text,
  address text,
  category text,
  years_at_shop int,
  logo_url text,
  google_maps_url text,
  google_place_id text,
  write_review_url text,
  resolved_place text,
  reply_tone text not null default 'friendly',
  reply_language text not null default 'english',
  about_business text check (char_length(about_business) <= 1000),
  auto_reply_mode text not null default 'off',
  gate_mode boolean not null default true,
  status business_status not null default 'draft',
  referral_code text unique not null,
  referred_by uuid references businesses(id),
  qr_direct_to_google boolean not null default false,
  is_demo boolean not null default false,
  monthly_ai_cap_inr int not null default 250,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_businesses_status on businesses (status);
create index if not exists idx_businesses_place on businesses (google_place_id);

create table if not exists slug_redirects (
  old_slug text primary key,
  business_id uuid not null references businesses(id) on delete cascade,
  expires_at timestamptz not null default (now() + interval '90 days'),
  created_at timestamptz not null default now()
);

create table if not exists members (
  user_id uuid not null references auth.users(id) on delete cascade,
  business_id uuid not null references businesses(id) on delete cascade,
  role text not null default 'owner',
  is_super_admin boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, business_id)
);

create table if not exists business_chips (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  label text not null,
  sentiment text not null default 'positive',
  position int not null default 0
);
create index if not exists idx_business_chips_biz_pos on business_chips (business_id, position);

create table if not exists qr_scans (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  session_id text not null,
  scanned_at timestamptz not null default now(),
  device_type text,
  user_agent text,
  ip_hash text,
  is_test boolean not null default false,
  what_happened text default 'Opened, left at the star screen',
  result_badge text default 'Dropped',
  unique (business_id, session_id)
);
create index if not exists idx_qr_scans_biz_time on qr_scans (business_id, scanned_at desc);

create table if not exists review_drafts (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  scan_id uuid references qr_scans(id) on delete set null,
  rating smallint not null check (rating between 1 and 5),
  chips text[] not null default '{}',
  own_words text,
  language text not null default 'english',
  draft_text text,
  final_text text,
  status text not null default 'rated',
  generation_count int not null default 0,
  copied_at timestamptz,
  opened_google_at timestamptz,
  marked_posted_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists idx_review_drafts_biz_time on review_drafts (business_id, created_at desc);

create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  source review_source not null,
  external_review_id text,
  draft_id uuid references review_drafts(id) on delete set null,
  reviewer_name text not null,
  rating smallint not null check (rating between 1 and 5),
  comment text,
  reviewed_at timestamptz not null,
  reply_state reply_state not null default 'none',
  suggested_reply text,
  reply_text text,
  reply_posted_at timestamptz,
  reply_posted_via text,
  reported_at timestamptz,
  report_count int not null default 0,
  created_at timestamptz not null default now(),
  unique (business_id, external_review_id)
);
create index if not exists idx_reviews_biz_time on reviews (business_id, reviewed_at desc);
create index if not exists idx_reviews_biz_state on reviews (business_id, reply_state);

create table if not exists feedback (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  scan_id uuid references qr_scans(id) on delete set null,
  rating smallint not null check (rating between 1 and 5),
  tags text[] not null default '{}',
  message text not null check (char_length(message) between 10 and 600),
  customer_name text,
  customer_phone text,
  status feedback_status not null default 'unseen',
  seen_at timestamptz,
  internal_note text,
  created_at timestamptz not null default now()
);
create index if not exists idx_feedback_biz_status_time on feedback (business_id, status, created_at desc);
create unique index if not exists idx_one_feedback_per_scan on feedback (business_id, scan_id) where scan_id is not null;

create table if not exists plans (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  price_inr int not null,
  interval plan_interval not null,
  outlet_limit int not null default 1,
  active boolean not null default true,
  tagline text,
  features text[] not null default '{}'
);

create table if not exists subscriptions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  plan_id uuid not null references plans(id),
  status subscription_status not null default 'trialing',
  started_at timestamptz not null default now(),
  ends_at timestamptz not null,
  amount_inr int,
  credit_used_inr int not null default 0,
  payment_ref text,
  payment_mode text,
  created_by uuid,
  created_at timestamptz not null default now()
);
create index if not exists idx_subscriptions_biz_ends on subscriptions (business_id, ends_at desc);

create table if not exists invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text unique not null,
  business_id uuid not null references businesses(id) on delete cascade,
  plan_name text not null,
  reference text not null,
  amount_inr int not null,
  status text not null default 'Paid',
  attempt_count int default 1,
  failure_reason text,
  refund_reason text,
  issued_at timestamptz not null default now()
);

create table if not exists referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_business_id uuid not null references businesses(id),
  referee_business_id uuid references businesses(id),
  code text not null,
  status referral_status not null default 'pending',
  credit_percent numeric(5,2) not null default 24.00,
  credit_amount_inr int,
  converted_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists credit_ledger (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  kind credit_kind not null,
  amount_inr int not null,
  referral_id uuid references referrals(id),
  note text,
  created_at timestamptz not null default now()
);

create table if not exists ai_generations (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  kind ai_kind not null,
  model text not null,
  input_tokens int,
  output_tokens int,
  latency_ms int,
  output text,
  flagged boolean not null default false,
  cost_inr numeric(8,2) not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists idx_ai_generations_biz_time on ai_generations (business_id, created_at desc);

create table if not exists business_notes (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  author text not null,
  text text not null,
  created_at timestamptz not null default now()
);

create table if not exists support_threads (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  subject text not null,
  unread boolean not null default true,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists support_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references support_threads(id) on delete cascade,
  sender text not null,
  sender_name text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists admin_feature_flags (
  key text primary key,
  label text not null,
  description text not null,
  enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  business_id uuid references businesses(id) on delete set null,
  action text not null,
  payload jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- 3. Helper functions & updated_at trigger
create or replace function touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_businesses_updated_at on businesses;
create trigger trg_businesses_updated_at
  before update on businesses
  for each row execute function touch_updated_at();

create or replace function caller_business_id()
returns uuid
language sql
stable
security definer
as $$
  select business_id
  from members
  where user_id = auth.uid()
  limit 1;
$$;

create or replace function compute_days_left_ist(ends_at timestamptz)
returns int
language sql
stable
as $$
  select greatest(0, ceil(extract(epoch from (ends_at - now())) / 86400.0)::int);
$$;

-- 4. Row Level Security
alter table businesses enable row level security;
alter table slug_redirects enable row level security;
alter table members enable row level security;
alter table business_chips enable row level security;
alter table qr_scans enable row level security;
alter table review_drafts enable row level security;
alter table reviews enable row level security;
alter table feedback enable row level security;
alter table plans enable row level security;
alter table subscriptions enable row level security;
alter table invoices enable row level security;
alter table referrals enable row level security;
alter table credit_ledger enable row level security;
alter table ai_generations enable row level security;
alter table business_notes enable row level security;
alter table support_threads enable row level security;
alter table support_messages enable row level security;
alter table admin_feature_flags enable row level security;
alter table audit_logs enable row level security;

drop policy if exists members_self on members;
create policy members_self on members
  for select using (user_id = auth.uid());

drop policy if exists businesses_isolation on businesses;
create policy businesses_isolation on businesses
  for all using (id in (select business_id from members where user_id = auth.uid()));

drop policy if exists chips_isolation on business_chips;
create policy chips_isolation on business_chips
  for all using (business_id in (select business_id from members where user_id = auth.uid()));

drop policy if exists scans_isolation on qr_scans;
create policy scans_isolation on qr_scans
  for select using (business_id in (select business_id from members where user_id = auth.uid()));

drop policy if exists drafts_isolation on review_drafts;
create policy drafts_isolation on review_drafts
  for select using (business_id in (select business_id from members where user_id = auth.uid()));

drop policy if exists reviews_isolation on reviews;
create policy reviews_isolation on reviews
  for all using (business_id in (select business_id from members where user_id = auth.uid()));

drop policy if exists feedback_isolation on feedback;
create policy feedback_isolation on feedback
  for all using (business_id in (select business_id from members where user_id = auth.uid()));

drop policy if exists plans_public_read on plans;
create policy plans_public_read on plans
  for select using (active = true);

drop policy if exists subscriptions_isolation on subscriptions;
create policy subscriptions_isolation on subscriptions
  for select using (business_id in (select business_id from members where user_id = auth.uid()));

drop policy if exists invoices_isolation on invoices;
create policy invoices_isolation on invoices
  for select using (business_id in (select business_id from members where user_id = auth.uid()));

drop policy if exists referrals_isolation on referrals;
create policy referrals_isolation on referrals
  for select using (referrer_business_id in (select business_id from members where user_id = auth.uid()));

drop policy if exists credit_ledger_isolation on credit_ledger;
create policy credit_ledger_isolation on credit_ledger
  for select using (business_id in (select business_id from members where user_id = auth.uid()));

drop policy if exists ai_generations_isolation on ai_generations;
create policy ai_generations_isolation on ai_generations
  for select using (business_id in (select business_id from members where user_id = auth.uid()));

drop policy if exists support_threads_isolation on support_threads;
create policy support_threads_isolation on support_threads
  for all using (business_id in (select business_id from members where user_id = auth.uid()));

-- 5. Storage bucket for shop logos (2 MB max, public read)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('logos', 'logos', true, 2097152, array['image/png', 'image/jpeg'])
on conflict (id) do nothing;
