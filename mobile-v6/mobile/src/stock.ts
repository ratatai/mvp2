import type { Listing } from '@/domain/listing.contract';

export function stockValues(price: string, quantity: string, sale?: string | null) {
  const p = price.trim().replace(',', '.');
  const q = quantity.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(p) || +p <= 0 || +p > 1000000) throw Error('€');
  if (!/^\d+$/.test(q) || +q < 1 || +q > 100 ||
      (sale === 'pair' && +q % 2 !== 0) || (sale === 'set' && +q < 2)) throw Error('quantity');
  return {price: +p, quantity: +q};
}

export function editStock(row: Listing, price: string, quantity: string): Listing {
  if (!row.slug.startsWith('local-')) throw Error('demo');
  const sale = row.category === 'padangos' ? row.specs.sale_unit :
    row.category === 'komplektiniai_ratai' ? row.specs.tire.sale_unit : null;
  const values = stockValues(price, quantity, sale);
  const prefix = row.title + ' · ' + row.city + ' · ';
  const description = row.description === prefix + row.quantity + ' ×'
    ? prefix + values.quantity + ' ×' : row.description;
  return {...row, ...values, description, updated_at: new Date().toISOString()};
}
