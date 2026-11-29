-- All automatic student credentials use six decimal digits. Parent credentials
-- remain teacher-scoped and keep their independent six-digits-plus-letter format.
create function public.new_student_portal_password() returns text
language plpgsql volatile security invoker set search_path='' as $$
declare bytes bytea; value bigint;
begin
 loop
  bytes:=extensions.gen_random_bytes(4);
  value:=get_byte(bytes,0)::bigint*16777216+get_byte(bytes,1)::bigint*65536+get_byte(bytes,2)::bigint*256+get_byte(bytes,3);
  exit when value<4294800000;
 end loop;
 return (100000+value%900000)::text;
end $$;
revoke all on function public.new_student_portal_password() from public,anon,authenticated;
-- Pure random generation reads no identities. Staff INSERT defaults need EXECUTE.
grant execute on function public.new_student_portal_password() to service_role,authenticated;
alter table public.students alter column portal_password set default public.new_student_portal_password();

do $$
declare source text; old_generator text:='substr(replace(gen_random_uuid()::text,''-'',''''),1,12)';
begin
 select pg_get_functiondef('public.assistant_workspace(text,text,text,text,jsonb)'::regprocedure) into source;
 if strpos(source,old_generator)=0 then raise exception 'ASSISTANT_STUDENT_GENERATOR_CONTRACT_CHANGED';end if;
 source:=replace(source,old_generator,'public.new_student_portal_password()');
 execute source;
end $$;
