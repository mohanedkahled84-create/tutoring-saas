-- Retain legacy credentials for audit, but revoke every global session.
alter table public.parent_family_accounts add column tenant_id uuid references public.tenants(id) on delete cascade;
alter table public.parent_family_accounts add column login_fingerprint text;
alter table public.parent_family_accounts drop constraint parent_family_accounts_phone_key;
alter table public.parent_family_accounts add constraint parent_account_teacher_phone_key unique(tenant_id,phone);
alter table public.parent_family_accounts add constraint parent_account_phone_password_key unique(phone,login_fingerprint);
alter table public.parent_family_accounts add constraint parent_account_scope_complete check ((tenant_id is null) = (login_fingerprint is null));
update public.parent_family_accounts set credential_version=credential_version+1;
delete from public.parent_family_sessions;
-- Old backend instances must fail closed instead of provisioning global credentials.
create or replace function public.parent_family_delivery(p_tenant_id uuid,p_student_id uuid,p_hash text,p_cipher text,p_phone text)
returns jsonb language sql security invoker set search_path = '' as $$ select null::jsonb $$;
create or replace function public.parent_family_delivery(p_tenant_id uuid,p_student_id uuid,p_hash text,p_cipher text,p_phone text,p_fingerprint text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare v_phone text; v_account public.parent_family_accounts;
begin
 select public.parent_family_phone(parent_phone) into v_phone from public.students where id=p_student_id and tenant_id=p_tenant_id;
 if v_phone is null or v_phone is distinct from p_phone then return null; end if;
 if p_fingerprint !~ '^[a-f0-9]{64}$' then return null; end if;
 insert into public.parent_family_accounts(tenant_id,phone,password_hash,password_cipher,login_fingerprint) values(p_tenant_id,v_phone,p_hash,p_cipher,p_fingerprint)
 on conflict(tenant_id,phone) do nothing;
 select * into v_account from public.parent_family_accounts where phone=v_phone and tenant_id=p_tenant_id for update;
 if v_account.last_requested_at > now()-interval '60 seconds' then return jsonb_build_object('limited',true); end if;
 update public.parent_family_accounts set last_requested_at=now() where id=v_account.id;
 return jsonb_build_object('phone',v_phone,'password_cipher',v_account.password_cipher);
end; $$;

create or replace function public.parent_family_identity(p_token_hash text,p_origin text) returns jsonb
language sql stable security invoker set search_path = '' as $$
 select jsonb_build_object('id',s.id,'family_id',a.id,'tenant_id',a.tenant_id,'phone',a.phone,'root_id',s.root_id,'credential_version',a.credential_version,'expires_at',s.expires_at)
 from public.parent_family_sessions s join public.parent_family_accounts a on a.id=s.family_id
 where s.token_hash=p_token_hash and s.origin=p_origin and s.expires_at>now() and s.credential_version=a.credential_version and a.tenant_id is not null;
$$;

create or replace function public.parent_family_directory(p_token_hash text,p_origin text) returns jsonb
language sql stable security invoker set search_path = '' as $$
 with identity as(select public.parent_family_identity(p_token_hash,p_origin) i)
 select case when i is null then null else jsonb_build_object('tenant_id',i->>'tenant_id','expires_at',i->>'expires_at','students',coalesce((
 select jsonb_agg(jsonb_build_object('id',s.id,'tenant_id',s.tenant_id,'name',s.name,'student_code',s.student_code,
 'teacher_name',coalesce(nullif(c->'platform'->>'display_title',''),
   (select nullif(u.full_name,'') from public.users u where u.tenant_id=s.tenant_id and u.role in ('owner','teacher','center_owner') order by u.created_at,u.id limit 1),
   (select t.name from public.tenants t where t.id=s.tenant_id),'المعلم'),
 'presentation',c->'platform') order by s.name,s.tenant_id,s.id)
 from public.students s cross join lateral (select public.portal_tenant_context(s.tenant_id) c) ctx
 where public.parent_family_phone(s.parent_phone)=i->>'phone' and s.tenant_id=(i->>'tenant_id')::uuid), '[]'::jsonb)) end from identity;
$$;

create or replace function public.parent_family_context(p_token_hash text,p_origin text,p_student_id uuid) returns jsonb
language sql stable security invoker set search_path = '' as $$
 with identity as(select public.parent_family_identity(p_token_hash,p_origin) i)
 select public.portal_student_context(s.id,s.tenant_id,null) from public.students s, identity
 where i is not null and s.id=p_student_id and public.parent_family_phone(s.parent_phone)=i->>'phone' and s.tenant_id=(i->>'tenant_id')::uuid;
$$;

create or replace function public.parent_family_redeem(p_ticket_hash text,p_origin text,p_token_hash text) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare v_ticket public.parent_family_handoffs; v_source public.parent_family_sessions; v_account public.parent_family_accounts; v_context jsonb;
begin
 -- Inspect without a ticket lock, then acquire the account lock FIRST, as logout does.
 -- Deleting the ticket first could deadlock against logout's cascading handoff deletion.
 select * into v_ticket from public.parent_family_handoffs where ticket_hash=p_ticket_hash and target_origin=p_origin and expires_at>now();
 if not found then return null; end if;
 select * into v_source from public.parent_family_sessions where id=v_ticket.session_id and expires_at>now();
 if not found then return null; end if;
 select * into v_account from public.parent_family_accounts where id=v_source.family_id and credential_version=v_source.credential_version and tenant_id is not null for update;
 if not found then return null; end if;
 -- Same account lock as logout: a concurrent transfer cannot survive revocation.
 perform 1 from public.parent_family_sessions where id=v_source.id and expires_at>now();
 if not found then return null; end if;
 delete from public.parent_family_handoffs where ticket_hash=p_ticket_hash and target_origin=p_origin and expires_at>now() returning * into v_ticket;
 if not found then return null; end if;
 select public.portal_student_context(s.id,s.tenant_id,null) into v_context from public.students s
 where s.id=v_ticket.student_id and public.parent_family_phone(s.parent_phone)=v_account.phone and s.tenant_id=v_account.tenant_id;
 if v_context is null then return null; end if;
 insert into public.parent_family_sessions(family_id,token_hash,root_id,origin,credential_version,expires_at)
 values(v_source.family_id,p_token_hash,v_source.root_id,p_origin,v_source.credential_version,v_source.expires_at);
 return jsonb_build_object('context',v_context,'expires_at',v_source.expires_at);
end; $$;


revoke execute on function public.parent_family_delivery(uuid,uuid,text,text,text,text) from public,anon,authenticated;
grant execute on function public.parent_family_delivery(uuid,uuid,text,text,text,text) to service_role;
