begin;
do $$
declare tid uuid:=gen_random_uuid(); s1 uuid:=gen_random_uuid(); s2 uuid:=gen_random_uuid();
 slug text:='test-'||substr(replace(gen_random_uuid()::text,'-',''),1,12); count_rows integer;
begin
 insert into public.tenants(id,name) values(tid,'Publication isolation test');
 update public.tenants set subscription_status='active' where id=tid;
 delete from public.commercial_subscription_periods where tenant_id=tid;
 insert into public.commercial_subscriptions(tenant_id,plan_id,period_start,period_end) values(tid,'pro_v1',now()-interval '1 hour',now()+interval '30 days') on conflict(tenant_id) do update set plan_id=excluded.plan_id,period_start=excluded.period_start,period_end=excluded.period_end;
 insert into public.students(id,tenant_id,name,code,student_code,student_phone,parent_phone) values
 (s1,tid,'One','UP1','UP1','201099999991','201099999993'),(s2,tid,'Two','UP2','UP2','201099999992','201099999993');
 insert into public.students(tenant_id,name,code,student_code,parent_phone) values(tid,'Parent only','UP3','UP3','201099999993');
 insert into public.portal_platform_observations(tenant_id) values(tid);
 insert into public.tenant_platform_settings(tenant_id,subdomain,display_title,subject_title,is_active) values(tid,slug,'Test teacher','Test subject',true);
 insert into public.portal_domain_bindings(tenant_id,subdomain) values(tid,slug);
 perform public.refresh_platform_link_updates();
 select count(*) into count_rows from public.portal_platform_link_updates where tenant_id=tid and status='pending';
 if count_rows<>2 then raise exception 'Expected two student invitations, got %',count_rows; end if;
 perform public.refresh_platform_link_updates();
 select count(*) into count_rows from public.portal_platform_link_updates where tenant_id=tid;
 if count_rows<>2 then raise exception 'Repeated polling duplicated invitations'; end if;
 update public.tenant_platform_settings set is_active=false where tenant_id=tid;
 perform public.refresh_platform_link_updates();
 if exists(select 1 from public.portal_platform_link_updates where tenant_id=tid and status='pending') then raise exception 'Deactivated domain still queued'; end if;
 update public.tenant_platform_settings set is_active=true where tenant_id=tid;
 perform public.refresh_platform_link_updates();
 select count(*) into count_rows from public.portal_platform_link_updates where tenant_id=tid and status='pending';
 if count_rows<>2 then raise exception 'Reactivation did not enqueue new platform link'; end if;
 if has_function_privilege('anon','public.refresh_platform_link_updates()','EXECUTE') or has_table_privilege('authenticated','public.portal_platform_link_updates','SELECT') then raise exception 'Private event access exposed'; end if;
end $$;
rollback;
