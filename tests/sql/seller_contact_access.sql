-- Local disposable Supabase only. All test rows roll back.
begin;
insert into auth.users (id) values
 ('10000000-0000-4000-8000-000000000001'),
 ('10000000-0000-4000-8000-000000000002');
update public.profiles set display_name='Test Seller', city='Vilnius', phone='TEST', phone_is_public=false
where id='10000000-0000-4000-8000-000000000002';
insert into public.listings(user_id,category,title,description,condition,price,quantity,city,specs,status,moderation_status,slug)
select '10000000-0000-4000-8000-000000000002','padangos','Test 205/55 R16','synthetic example','used',100,4,'Vilnius','{"width":205}',s,m,'contacts-test-'||k
from (values ('active','approved','active'),('draft','approved','draft'),('sold','approved','sold'),
 ('active','pending','pending'),('active','rejected','rejected'),('archived','approved','archived')) as l(s,m,k);
select set_config('test.active_id',id::text,true) from public.listings where slug='contacts-test-active';
select set_config('test.all_ids',array_agg(id)::text,true) from public.listings where slug like 'contacts-test-%';

create function pg_temp.check_contacts(expected text) returns void language plpgsql as $$
begin
 if (select count(*) from public.listing_sellers where listing_id=any(current_setting('test.all_ids')::uuid[])) <> 1
 or not exists (select from public.listing_sellers where listing_id=current_setting('test.active_id')::uuid
 and display_name='Test Seller' and city='Vilnius' and phone is not distinct from expected)
 then raise exception 'Unexpected public contact rows'; end if;
 if has_schema_privilege(current_user,'ratatai_contacts','usage')
 or has_table_privilege(current_user,'public.listing_sellers','INSERT,UPDATE,DELETE,TRUNCATE,TRIGGER,REFERENCES')
 then raise exception 'Excessive privileges'; end if;
end $$;
set local role anon;
select pg_temp.check_contacts(null);
reset role;
set local role authenticated;
set local request.jwt.claim.sub='10000000-0000-4000-8000-000000000001';
select pg_temp.check_contacts(null);
set local request.jwt.claim.sub='10000000-0000-4000-8000-000000000002';
select pg_temp.check_contacts(null);
update public.profiles set phone_is_public=true where id=auth.uid();
reset role;
set local role anon;
select pg_temp.check_contacts('TEST');
reset role;
rollback;
