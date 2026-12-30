-- PostgreSQL 15+. Apply after the canonical schema and security policies.
-- Keep the profile table owner-only. Restrict elevated reads to one public
-- listing at a time and repeat the publication checks inside the function.
create schema ratatai_contacts;
revoke all on schema ratatai_contacts from public, anon, authenticated;

create function ratatai_contacts.for_listing(target uuid)
returns table(display_name text, city text, phone text)
language sql stable strict security definer
set search_path = ''
as $contact$
  select p.display_name, p.city,
         case when p.phone_is_public then p.phone else null::text end
  from public.listings as l
  join public.profiles as p on p.id = l.user_id
  where l.id = target and l.status = 'active' and l.moderation_status = 'approved'
$contact$;

revoke all on function ratatai_contacts.for_listing(uuid) from public, anon, authenticated;
grant execute on function ratatai_contacts.for_listing(uuid) to anon, authenticated, service_role;

-- The view uses listing RLS. No direct schema access to the helper is needed.
create or replace view public.listing_sellers
with (security_invoker = true, security_barrier = true) as
select l.id as listing_id, contact.display_name, contact.city, contact.phone
from public.listings as l
cross join lateral ratatai_contacts.for_listing(l.id) as contact
where l.status = 'active' and l.moderation_status = 'approved';

revoke all on public.listing_sellers from public, anon, authenticated;
grant select on public.listing_sellers to anon, authenticated;
comment on view public.listing_sellers is
  'Read-only seller details for approved active listings. Phone requires seller opt-in.';
