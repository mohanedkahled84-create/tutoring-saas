-- A retired global credential cannot consume the first invitation for a new
-- teacher-scoped parent account. Preserve the old reservation as private audit.
-- This migration never sends a message or retries an uncertain provider attempt.
create table public.portal_parent_credential_reissues (
 tenant_id uuid not null references public.tenants(id) on delete cascade,
 phone text not null, previous_queue_id uuid, previous_send_started_at timestamptz,
 previous_created_at timestamptz not null, migrated_at timestamptz not null default now(),
 primary key(tenant_id,phone)
);
alter table public.portal_parent_credential_reissues enable row level security;
revoke all on public.portal_parent_credential_reissues from public,anon,authenticated;
grant all on public.portal_parent_credential_reissues to service_role;

insert into public.portal_parent_credential_reissues(tenant_id,phone,previous_queue_id,previous_send_started_at,previous_created_at)
select d.tenant_id,d.recipient_key,d.queue_id,d.send_started_at,d.created_at
from public.portal_onboarding_deliveries d join public.parent_family_accounts a on a.phone=d.recipient_key and a.tenant_id is null
where d.recipient_type='parent' and d.created_at<=coalesce(a.last_requested_at,a.created_at)
 and not exists(select 1 from public.parent_family_accounts scoped where scoped.tenant_id=d.tenant_id and scoped.phone=d.recipient_key)
 and exists(select 1 from public.students s where s.tenant_id=d.tenant_id and public.parent_family_phone(s.parent_phone)=d.recipient_key)
on conflict do nothing;

delete from public.portal_onboarding_deliveries d using public.portal_parent_credential_reissues r
where d.recipient_type='parent' and d.tenant_id=r.tenant_id and d.recipient_key=r.phone
 and d.queue_id is not distinct from r.previous_queue_id
 and d.send_started_at is not distinct from r.previous_send_started_at
 and d.created_at=r.previous_created_at;
