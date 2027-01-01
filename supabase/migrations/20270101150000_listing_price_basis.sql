-- No default and no backfill. Historical amounts can be per item or per lot.
alter table public.listings add column price_basis text
  constraint listings_price_basis_check check (price_basis = 'unit');
comment on column public.listings.price_basis is
  'unit = EUR per item; NULL = unconfirmed historical basis. Never divide by quantity.';
