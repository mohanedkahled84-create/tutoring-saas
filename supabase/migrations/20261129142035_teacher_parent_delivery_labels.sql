-- Label credentials with the exact sending teacher. No credential reset.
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
 return jsonb_build_object('phone',v_phone,'password_cipher',v_account.password_cipher,'teacher_name',coalesce(
  (select nullif(u.full_name,'') from public.users u where u.tenant_id=p_tenant_id and u.role in ('owner','teacher','center_owner') order by u.created_at,u.id limit 1),
  (select t.name from public.tenants t where t.id=p_tenant_id),'المعلم'));
end; $$;

