-- Run against the isolated database after six_digit_student_portal_passwords.
begin;
do $$
declare tid uuid:=gen_random_uuid(); pin text;
begin
 if exists(select 1 from generate_series(1,2000) where public.new_student_portal_password() !~ '^[1-9][0-9]{5}$') then raise exception 'INVALID_STUDENT_PIN';end if;
 insert into public.tenants(id,name) values(tid,'Student PIN default test');
 insert into public.students(tenant_id,name,code,student_code) values(tid,'PIN test','PIN1','PIN1') returning portal_password into pin;
 if pin !~ '^[1-9][0-9]{5}$' then raise exception 'INVALID_INSERT_DEFAULT';end if;
 if strpos(pg_get_functiondef('public.assistant_workspace(text,text,text,text,jsonb)'::regprocedure),'public.new_student_portal_password()')=0 then raise exception 'ASSISTANT_GENERATOR_NOT_PATCHED';end if;
end $$;
rollback;
