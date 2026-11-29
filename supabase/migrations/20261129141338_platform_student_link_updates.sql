-- Observe publication transitions without re-sending to all existing platforms on deploy.
create table public.portal_platform_observations (
 tenant_id uuid primary key references public.tenants(id) on delete cascade,
 subdomain text, generation integer not null default 0
);
create table public.portal_platform_link_updates (
 id uuid primary key default gen_random_uuid(),
 tenant_id uuid not null references public.portal_platform_observations(tenant_id) on delete cascade,
 student_id uuid not null references public.students(id) on delete cascade,
 generation integer not null, status text not null default 'pending' check(status in ('pending','sending','sent','failed','unknown','superseded')),
 created_at timestamptz not null default now(), sent_at timestamptz, meta_message_id text,
 unique(tenant_id,generation,student_id)
);
create index portal_platform_link_updates_pending_idx on public.portal_platform_link_updates(created_at,id) where status='pending';
create index portal_platform_link_updates_student_idx on public.portal_platform_link_updates(student_id);
alter table public.portal_platform_observations enable row level security;
alter table public.portal_platform_link_updates enable row level security;
revoke all on public.portal_platform_observations,public.portal_platform_link_updates from public,anon,authenticated;
grant all on public.portal_platform_observations,public.portal_platform_link_updates to service_role;

insert into public.portal_platform_observations(tenant_id,subdomain)
select t.id,case when c->'platform'->>'subdomain'=c->>'bound_subdomain' and (c->'platform'->>'is_active')::boolean then c->>'bound_subdomain' else null end
from public.tenants t cross join lateral (select public.portal_tenant_context(t.id) c) ctx;

create function public.refresh_platform_link_updates() returns void language plpgsql security invoker set search_path='' as $$
declare item record; prev public.portal_platform_observations; dest text; next_generation integer;
begin
 if not pg_try_advisory_xact_lock(119087,4432) then return; end if;
 for item in select t.id,public.portal_tenant_context(t.id) c from public.tenants t where t.status='active' and t.deleted_at is null loop
  dest:=case when item.c->'platform'->>'subdomain'=item.c->>'bound_subdomain' and (item.c->'platform'->>'is_active')::boolean then item.c->>'bound_subdomain' else null end;
  insert into public.portal_platform_observations(tenant_id) values(item.id) on conflict do nothing;
  select * into prev from public.portal_platform_observations where tenant_id=item.id for update;
  if prev.subdomain is not distinct from dest then continue; end if;
  next_generation:=prev.generation+1;
  update public.portal_platform_observations set subdomain=dest,generation=next_generation where tenant_id=item.id;
  update public.portal_platform_link_updates set status='superseded' where tenant_id=item.id and status='pending';
  if dest is not null then
   insert into public.portal_platform_link_updates(tenant_id,student_id,generation)
   select item.id,s.id,next_generation from public.students s where s.tenant_id=item.id and public.parent_family_phone(s.student_phone) is not null
   on conflict do nothing;
  end if;
 end loop;
end $$;
revoke all on function public.refresh_platform_link_updates() from public,anon,authenticated;
grant execute on function public.refresh_platform_link_updates() to service_role;
