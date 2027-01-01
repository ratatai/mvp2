/**
 * Prices.
 *
 * The business rule: `price` on a listing is always the price of ONE item, in
 * EUR — also when the items are sold only as a pair or as a full set. The sale
 * unit decides which quantities a buyer can take; it never changes what the
 * number means.
 *
 * This module turns a listing's price, quantity and sale unit into what a
 * buyer pays for the quantity they asked for.
 *
 * No framework imports: the same file is used by the website and by the
 * mobile app.
 */

import type { SaleUnit } from './canonical';

export interface PriceTerms {
  /** Price of one item, in EUR. */
  readonly price: number;
  /** How many items the listing offers. */
  readonly quantity: number;
  /** How the seller splits the lot. Null when the seller did not say. */
  readonly saleUnit: SaleUnit | null;
}

export type PriceQuote =
  /** No particular quantity was asked for: everything on offer. */
  | {
      readonly kind: 'lot';
      readonly quantity: number;
      readonly total: number;
      readonly perItem: number;
    }
  /** The buyer can take exactly the quantity they asked for. */
  | {
      readonly kind: 'exact';
      readonly quantity: number;
      readonly total: number;
      readonly perItem: number;
    }
  /** The seller sells a different quantity than the one asked for. */
  | {
      readonly kind: 'other_quantity_only';
      readonly wanted: number;
      readonly quantity: number;
      readonly total: number;
      readonly perItem: number;
    }
  /** Fewer items on offer than the buyer wants. */
  | { readonly kind: 'not_enough'; readonly wanted: number; readonly available: number };

function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

/**
 * Works out what a buyer pays for `wanted` items of a listing.
 *
 * `wanted` is the quantity chosen in the search (2 for "a pair"); leave it
 * undefined to get the total for everything on offer. Amounts are computed in
 * whole cents.
 */
export function quotePrice(terms: PriceTerms, wanted?: number): PriceQuote {
  const quantity = isPositiveInteger(terms.quantity) ? terms.quantity : 1;
  const cents = Math.round(terms.price * 100);
  const perItem = cents / 100;
  const totalFor = (count: number): number => (cents * count) / 100;

  if (!isPositiveInteger(wanted)) {
    return { kind: 'lot', quantity, total: totalFor(quantity), perItem };
  }

  if (wanted > quantity) {
    return { kind: 'not_enough', wanted, available: quantity };
  }

  // A seller who did not say how the lot is split sells item by item:
  // that is what a per-item price means on its own.
  const unit: SaleUnit = terms.saleUnit ?? 'single';

  if (unit === 'set' && wanted !== quantity) {
    return {
      kind: 'other_quantity_only',
      wanted,
      quantity,
      total: totalFor(quantity),
      perItem,
    };
  }

  if (unit === 'pair' && wanted % 2 !== 0) {
    // An odd request against pairs: offer the next pair up, capped by the lot.
    const pairs = Math.min(wanted + 1, quantity - (quantity % 2));
    const offered = pairs >= 2 ? pairs : quantity;
    return {
      kind: 'other_quantity_only',
      wanted,
      quantity: offered,
      total: totalFor(offered),
      perItem,
    };
  }

  return { kind: 'exact', quantity: wanted, total: totalFor(wanted), perItem };
}
