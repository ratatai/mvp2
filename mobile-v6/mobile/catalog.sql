-- Read-only snapshot for an isolated local test database. Save the single JSON result.
select coalesce(json_agg(t), '[]'::json) as catalog
from (
  select id,slug,title,category,condition,price,currency,quantity,country,city,specs,
         status,moderation_status,created_at,updated_at,published_at
  from public.listings
  where status='active' and moderation_status='approved'
  order by published_at desc nulls last,id
  limit 100
) t;
