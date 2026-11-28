-- Platform CRM is server-only and independent of the legacy Airtable quota.
create table public.admin_crm_leads (
 id uuid primary key default gen_random_uuid(),
 name text not null check (length(btrim(name)) between 1 and 160),
 phone text not null check (phone ~ '^[0-9]{10,15}$'),
 stage text not null default 'جاهز للإرسال' check (stage in ('جاهز للإرسال','تم الإرسال','تم الرد','عميل محتمل (مهتم)','أصبح عميل (مشترك)','غير مهتم')),
 notes text not null default '' check (length(notes)<=4000),
 source text not null default 'manual' check (length(source)<=100),
 follow_up_at timestamptz,
 created_by uuid not null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.admin_crm_leads enable row level security;
revoke all on table public.admin_crm_leads from public, anon, authenticated;
grant select,insert,update,delete on table public.admin_crm_leads to service_role;
create index admin_crm_leads_updated_idx on public.admin_crm_leads(updated_at desc);
create index admin_crm_leads_followup_idx on public.admin_crm_leads(follow_up_at) where follow_up_at is not null;
