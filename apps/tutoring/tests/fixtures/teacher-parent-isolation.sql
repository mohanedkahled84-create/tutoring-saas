-- Run only on the isolated test project. Every fixture is rolled back.
begin;
do $$
declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); ca uuid:=gen_random_uuid(); cb uuid:=gen_random_uuid(); cc uuid:=gen_random_uuid();
 pa uuid; pb uuid; sid uuid:=gen_random_uuid(); oldid uuid:=gen_random_uuid(); d jsonb; r jsonb;
 v_phone text:='201099999991'; origin text:='https://centerly-eg.com';
begin
 insert into public.tenants(id,name) values(a,'isolation A'),(b,'isolation B');
 insert into public.students(id,tenant_id,name,code,student_code,parent_phone,portal_password) values
 (ca,a,'Child A','ISO1','ISO1',v_phone,'111111'),(cb,a,'Child B','ISO2','ISO2',v_phone,'222222'),(cc,b,'Child C','ISO1','ISO1',v_phone,'333333');
 r:=public.parent_family_delivery(a,ca,'test-hash-a','test-cipher-a',v_phone,repeat('a',64));
 if r->>'password_cipher'<>'test-cipher-a' then raise exception 'First credential missing'; end if;
 r:=public.parent_family_delivery(b,cc,'test-hash-b','test-cipher-b',v_phone,repeat('b',64));
 if r->>'password_cipher'<>'test-cipher-b' then raise exception 'Second teacher reused first credential'; end if;
 select id into pa from public.parent_family_accounts where tenant_id=a and parent_family_accounts.phone=v_phone;
 select id into pb from public.parent_family_accounts where tenant_id=b and parent_family_accounts.phone=v_phone;
 if pa=pb then raise exception 'Accounts not isolated'; end if;
 -- Another teacher cannot reuse the same v_phone/password fingerprint.
 begin
  update public.parent_family_accounts set login_fingerprint=repeat('a',64) where id=pb;
  raise exception 'Shared password accepted';
 exception when unique_violation then null; end;
 insert into public.parent_family_sessions(id,family_id,token_hash,root_id,origin,credential_version,expires_at)
 values(sid,pa,'isolation-token-a',sid,origin,1,now()+interval '1 hour');
 d:=public.parent_family_directory('isolation-token-a',origin);
 if d->>'tenant_id'<>a::text or jsonb_array_length(d->'students')<>2 then raise exception 'Directory escaped teacher'; end if;
 if public.parent_family_context('isolation-token-a',origin,cc) is not null then raise exception 'Foreign child readable'; end if;
 if public.parent_family_context('isolation-token-a','https://other.centerly-eg.com',ca) is not null then raise exception 'Origin binding escaped'; end if;
 if public.parent_family_context('isolation-token-a',origin,ca) is null then raise exception 'Own child denied'; end if;
 update public.students set parent_phone=null where id=cb;
 if public.parent_family_context('isolation-token-a',origin,cb) is not null then raise exception 'Removed child readable'; end if;
 if jsonb_array_length(public.parent_family_directory('isolation-token-a',origin)->'students')<>1 then raise exception 'Removed child in directory'; end if;
 insert into public.parent_family_accounts(id,phone,password_hash,password_cipher) values(oldid,'201099999992','legacy','legacy');
 insert into public.parent_family_sessions(family_id,token_hash,root_id,origin,credential_version,expires_at)
 values(oldid,'isolation-legacy',gen_random_uuid(),origin,1,now()+interval '1 hour');
 if public.parent_family_identity('isolation-legacy',origin) is not null then raise exception 'Legacy global session accepted'; end if;
 if public.parent_family_delivery(a,ca,'legacy','legacy',v_phone) is not null then raise exception 'Old backend provisioned global credential'; end if;
 if public.parent_family_delivery(a,cc,'forged','forged',v_phone,repeat('c',64)) is not null then raise exception 'Teacher/student mismatch accepted'; end if;
 perform public.parent_family_logout('isolation-token-a',origin);
 if public.parent_family_identity('isolation-token-a',origin) is not null then raise exception 'Logged out session accepted'; end if;
 if has_table_privilege('anon','public.parent_family_accounts','SELECT') or has_function_privilege('anon','public.parent_family_directory(text,text)','EXECUTE') or has_function_privilege('authenticated','public.parent_family_delivery(uuid,uuid,text,text,text,text)','EXECUTE') then raise exception 'Private data exposed'; end if;
end $$;
rollback;
