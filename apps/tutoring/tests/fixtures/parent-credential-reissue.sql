begin;
do $$
declare tid uuid:=gen_random_uuid(); sid uuid:=gen_random_uuid(); old_queue uuid:=gen_random_uuid(); new_queue uuid:=gen_random_uuid(); v_phone text:='201099999985'; n integer;
begin
 insert into public.tenants(id,name) values(tid,'Parent credential reissue test');
 insert into public.students(id,tenant_id,name,code,student_code,parent_phone,student_phone) values(sid,tid,'Reissue test','RI1','RI1',v_phone,'201099999986');
 insert into public.parent_family_accounts(phone,password_hash,password_cipher,last_requested_at) values(v_phone,'legacy','legacy',now()+interval '1 second');
 insert into public.meta_portal_dispatch_queue(id,tenant_id,student_id,recipient_type,recipient_phone,template_name,parameters,status,scheduled_date)
 values(old_queue,tid::text,sid,'parent',v_phone,'centerly_student','[]'::jsonb,'sent',current_date);
 update public.portal_onboarding_deliveries set send_started_at=now() where queue_id=old_queue;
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

 if exists(select 1 from public.portal_onboarding_deliveries where tenant_id=tid and recipient_type='parent') then raise exception 'Retired credential blocked new invitation';end if;
 if not exists(select 1 from public.meta_portal_dispatch_queue where id=old_queue and status='sent') then raise exception 'Historical message lost';end if;
 if not exists(select 1 from public.portal_parent_credential_reissues where tenant_id=tid and previous_queue_id=old_queue) then raise exception 'Historical reservation lost';end if;
 insert into public.meta_portal_dispatch_queue(id,tenant_id,student_id,recipient_type,recipient_phone,template_name,parameters,status,scheduled_date)
 values(new_queue,tid::text,sid,'parent',v_phone,'centerly_parent_access_v2','[]'::jsonb,'pending',current_date);
 insert into public.meta_portal_dispatch_queue(tenant_id,student_id,recipient_type,recipient_phone,template_name,parameters,status,scheduled_date)
 values(tid::text,sid,'parent',v_phone,'centerly_parent_access_v2','[]'::jsonb,'pending',current_date);
 select count(*) into n from public.meta_portal_dispatch_queue where tenant_id=tid::text and status='pending';
 if n<>1 then raise exception 'Duplicate new invitation accepted';end if;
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

 if not exists(select 1 from public.portal_onboarding_deliveries where queue_id=new_queue) then raise exception 'Migration replay removed new invitation';end if;
end $$;
rollback;
