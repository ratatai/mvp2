-- Combined release check: seller_phone_private_by_default (#39) and
-- seller_contact_access (#47). Fresh disposable local PG17 only; stop on error.
begin;

do $$
begin
  if not exists (
    select from pg_class where oid = 'public.listing_sellers'::regclass
      and reloptions @> array['security_invoker=true']
  ) then
    raise exception 'Expected the invoker listing_sellers view from #47';
  end if;
end $$;

insert into auth.users (id) values
  ('10000000-0000-4000-8000-000000000011'),
  ('10000000-0000-4000-8000-000000000012');

create function pg_temp.expect_contact(expected text) returns void
language plpgsql security invoker as $$
declare
  actual text;
begin
  -- A missing listing must not count as a hidden phone.
  select phone into strict actual from public.listing_sellers
    where listing_id = '20000000-0000-4000-8000-000000000011';
  if actual is distinct from expected then
    raise exception 'Unexpected phone visibility for %', current_user;
  end if;
end $$;

set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000011';
-- Deliberately omit the visibility flag: exercise the signup trigger's default.
update public.profiles set phone = 'TEST' where id = auth.uid();
insert into public.listings (
  id, user_id, category, title, description, condition, price, quantity, city,
  specs, status, moderation_status, slug
) values (
  '20000000-0000-4000-8000-000000000011', auth.uid(), 'padangos',
  'Test 205/55 R16', 'Synthetic example', 'used', 100, 4, 'Vilnius',
  '{"brand":"Test","width":205,"aspect_ratio":55,"diameter":16,"season":"summer"}',
  'active', 'approved', 'contacts-phone-consent'
);

set local request.jwt.claim.sub = '';
set local role anon;
select pg_temp.expect_contact(null);

set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000012';
select pg_temp.expect_contact(null);
do $$
begin
  update public.profiles set phone_is_public = true
    where id = '10000000-0000-4000-8000-000000000011';
  if found then raise exception 'Another seller changed consent'; end if;
end $$;

set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000011';
update public.profiles set phone_is_public = true where id = auth.uid();
set local request.jwt.claim.sub = '';
set local role anon;
select pg_temp.expect_contact('TEST');

set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000011';
update public.profiles set phone_is_public = false where id = auth.uid();
set local request.jwt.claim.sub = '';
set local role anon;
select pg_temp.expect_contact(null);
rollback;
