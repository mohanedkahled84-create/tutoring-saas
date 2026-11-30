-- Preserve existing student, tenant and current-year checks; expose saved class labels.
create or replace function public.portal_upcoming_sessions(p_student uuid,p_tenant uuid) returns jsonb
language sql stable security invoker set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(x) order by x.session_date,x.start_time),'[]'::jsonb) from (
 select coalesce(se.rescheduled_to_date,se.session_date) as session_date,
  coalesce(public.announcement_clock_time(se.rescheduled_to_time),public.announcement_clock_time(se.session_time),se.start_time::text,public.announcement_clock_time(g.session_time)) as start_time,se.end_time,g.name as group_name,se.id,se.is_extra,se.extra_topic
 from public.sessions se join public.groups g on g.id=se.group_id and g.tenant_id=p_tenant
 join public.students st on st.id=p_student and st.tenant_id=p_tenant and st.archived_at is null
 where se.tenant_id=p_tenant and coalesce(se.rescheduled_to_date,se.session_date)>=(now() at time zone 'Africa/Cairo')::date
 and coalesce(se.status,'scheduled') not in ('ended','cancelled','canceled') and public.portal_group_in_current_year(g.id,p_tenant)
 and (st.group_id=g.id or exists(select 1 from public.group_students gs where gs.tenant_id=p_tenant and gs.student_id=st.id and gs.group_id=g.id))
 and (public.portal_preferences(p_tenant)->>'show_upcoming_sessions')::boolean
 order by coalesce(se.rescheduled_to_date,se.session_date),start_time limit 5
 ) x
$$;
