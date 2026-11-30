-- A dated homework closes at the end of that Cairo calendar day.
-- Extend the due date to reopen it; legacy late-acceptance flags no longer bypass it.
create or replace function public.homework_accepts_submission(p_material uuid,p_tenant uuid) returns boolean
language sql stable security invoker set search_path='' as $$
 select exists(select 1 from public.study_materials m where m.id=p_material and m.tenant_id=p_tenant and m.is_homework
  and (m.due_date is null or (now() at time zone 'Africa/Cairo')::date<=m.due_date))
$$;
revoke all on function public.homework_accepts_submission(uuid,uuid) from public,anon,authenticated;
grant execute on function public.homework_accepts_submission(uuid,uuid) to service_role;
create or replace function public.submit_verified_homework(p_student uuid,p_tenant uuid,p_material uuid,p_file_url text,p_file_name text,p_file_size bigint default null) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare m public.study_materials;result public.homework_submissions;
begin
 perform 1 from public.students where id=p_student and tenant_id=p_tenant and archived_at is null for share;
 if not found then raise exception 'HOMEWORK_TARGET_FORBIDDEN' using errcode='42501';end if;
 select * into m from public.study_materials where id=p_material and tenant_id=p_tenant for share;
 if m.id is null or not m.is_homework or not public.homework_target_allowed(p_student,p_tenant,p_material) then raise exception 'HOMEWORK_TARGET_FORBIDDEN' using errcode='42501';end if;
 perform 1 from public.tenants where id=p_tenant for share;
 if not public.homework_accepts_submission(p_material,p_tenant) then raise exception 'HOMEWORK_CLOSED' using errcode='23514';end if;
 if p_file_url not like p_tenant::text||'/'||p_material::text||'/'||p_student::text||'_%' or p_file_url like '%..%' then raise exception 'INVALID_FILE' using errcode='22023';end if;
 insert into public.homework_submissions(tenant_id,material_id,student_id,file_url,file_name,file_size,file_purged,status,submitted_at)
 values(p_tenant,p_material,p_student,p_file_url,p_file_name,p_file_size,false,'pending',now())
 on conflict(material_id,student_id) do update set file_url=excluded.file_url,file_name=excluded.file_name,file_size=excluded.file_size,file_purged=false,status='pending',submitted_at=now(),teacher_notes=null,reviewed_at=null returning * into result;
 return to_jsonb(result);
end;$$;
revoke all on function public.submit_verified_homework(uuid,uuid,uuid,text,text,bigint) from public,anon,authenticated;
grant execute on function public.submit_verified_homework(uuid,uuid,uuid,text,text,bigint) to service_role;
