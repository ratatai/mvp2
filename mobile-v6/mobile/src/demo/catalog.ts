/**
 * The demo catalog: demo rows pushed through the website's own mapper, and an
 * in-memory filter that mirrors the query in src/lib/repositories/listings.ts.
 * `price` is per item, so sorting by price is sorting by the stored number.
 *
 * No React Native imports: this file is unit tested under plain Node.
 */
import type { SaleUnit } from '@/domain/canonical';
import type { CatalogFilters } from '@/domain/filters';
import type { Listing } from '@/domain/listing.contract';
import { rowsToListings } from '@/domain/listing.mapper';
import { quotePrice, type PriceQuote, type PriceTerms } from '@/domain/pricing';
import type { ListingImageRow } from '@/lib/supabase/database.types';

import { DEMO_IMAGE_ROWS, DEMO_ROWS } from './rows';

export interface CatalogItem {
  readonly listing: Listing;
  readonly terms: PriceTerms;
}

function saleUnitOf(listing: Listing): SaleUnit | null {
  switch (listing.category) {
    case 'padangos':
      return listing.specs.sale_unit ?? null;
    case 'komplektiniai_ratai':
      return listing.specs.tire.sale_unit ?? null;
    case 'ratlankiai':
      return null;
  }
}

function buildCatalog(): { items: readonly CatalogItem[]; rejected: readonly string[] } {
  const images = new Map<string, ListingImageRow[]>();
  for (const image of DEMO_IMAGE_ROWS) {
    const list = images.get(image.listing_id) ?? [];
    list.push(image);
    images.set(image.listing_id, list);
  }

  const { listings, rejected } = rowsToListings(DEMO_ROWS, images);
  const items = listings.map((listing) => ({
    listing,
    terms: {
      price: listing.price,
      quantity: listing.quantity,
      saleUnit: saleUnitOf(listing),
    },
  }));

  return { items, rejected };
}

const built = buildCatalog();

export const DEMO_CATALOG: readonly CatalogItem[] = built.items;
/** Rows the shared validation refused. Must stay empty; a test checks it. */
export const DEMO_REJECTED: readonly string[] = built.rejected;

export const DEMO_CITIES: readonly string[] = Array.from(
  new Set(DEMO_CATALOG.map((item) => item.listing.city)),
).sort();

export function findBySlug(slug: string): CatalogItem | undefined {
  return DEMO_CATALOG.find((item) => item.listing.slug === slug);
}

function contains(haystack: string, needle: string): boolean {
  return haystack.toLocaleLowerCase('lt').includes(needle.trim().toLocaleLowerCase('lt'));
}

/** The tyre half of a listing, wherever its category keeps it. */
function tireOf(listing: Listing) {
  if (listing.category === 'padangos') return listing.specs;
  if (listing.category === 'komplektiniai_ratai') return listing.specs.tire;
  return null;
}

/**
 * Applies catalog filters to the demo data with the semantics of the server
 * query: exact size, `quantity >=`, case-insensitive city match, and technical
 * filters only inside a selected category.
 */
export function applyFilters(
  items: readonly CatalogItem[],
  filters: CatalogFilters,
): readonly CatalogItem[] {
  const matched = items.filter(({ listing }) => {
    if (filters.category !== undefined && listing.category !== filters.category) return false;
    if (filters.condition !== undefined && listing.condition !== filters.condition) return false;
    if (filters.city !== undefined && !contains(listing.city, filters.city)) return false;
    if (filters.priceMin !== undefined && listing.price < filters.priceMin) return false;
    if (filters.priceMax !== undefined && listing.price > filters.priceMax) return false;
    if (filters.quantity !== undefined && listing.quantity < filters.quantity) return false;

    if (filters.category === undefined) return true;

    const tire = tireOf(listing);
    const rim =
      listing.category === 'ratlankiai'
        ? listing.specs
        : listing.category === 'komplektiniai_ratai'
          ? listing.specs.rim
          : null;
    if (filters.pcd && filters.pcd !== rim?.pcd) return false;
    if (filters.etMin !== undefined && (!rim || rim.et < filters.etMin)) return false;
    if (filters.etMax !== undefined && (!rim || rim.et > filters.etMax)) return false;
    if (filters.cb !== undefined && rim?.cb !== filters.cb) return false;
    if (
      filters.q &&
      !contains([listing.title, rim?.fitment, listing.description].join(' '), filters.q)
    )
      return false;
    if (filters.diameter !== undefined && (tire?.diameter ?? rim?.diameter) !== filters.diameter)
      return false;
    const wantsTire =
      filters.width !== undefined ||
      filters.aspectRatio !== undefined ||
      filters.season !== undefined ||
      filters.treadDepthMin !== undefined ||
      filters.yearMin !== undefined;

    if (wantsTire) {
      if (tire === null) return false;
      if (filters.width !== undefined && tire.width !== filters.width) return false;
      if (filters.aspectRatio !== undefined && tire.aspect_ratio !== filters.aspectRatio)
        return false;
      if (filters.diameter !== undefined && tire.diameter !== filters.diameter) return false;
      if (filters.season !== undefined && tire.season !== filters.season) return false;
      if (
        filters.treadDepthMin !== undefined &&
        (tire.tread_depth === undefined || tire.tread_depth < filters.treadDepthMin)
      ) {
        return false;
      }
      if (
        filters.yearMin !== undefined &&
        (tire.manufacturing_year === undefined || tire.manufacturing_year < filters.yearMin)
      ) {
        return false;
      }
    }

    if (filters.brand !== undefined) {
      const brand = tire?.brand ?? (listing.category === 'ratlankiai' ? listing.specs.brand : '');
      if (!contains(brand, filters.brand)) return false;
    }

    return true;
  });

  const byNewest = (a: CatalogItem, b: CatalogItem) =>
    b.listing.created_at.localeCompare(a.listing.created_at) ||
    b.listing.id.localeCompare(a.listing.id);

  const sorted = [...matched];
  switch (filters.sort) {
    case 'price_asc':
      sorted.sort((a, b) => a.listing.price - b.listing.price || byNewest(a, b));
      break;
    case 'price_desc':
      sorted.sort((a, b) => b.listing.price - a.listing.price || byNewest(a, b));
      break;
    case 'newest':
      sorted.sort(byNewest);
      break;
  }

  return sorted;
}

export interface QuotedItem extends CatalogItem {
  readonly quote: PriceQuote;
}

export interface SplitResults {
  /** Listings the buyer can take in the quantity asked for. */
  readonly direct: readonly QuotedItem[];
  /** Listings sold only in a different quantity (a set that is not split). */
  readonly otherQuantity: readonly QuotedItem[];
}

/** Groups results the way the results screen shows them. */
export function splitByAvailability(
  items: readonly CatalogItem[],
  wanted: number | undefined,
): SplitResults {
  const direct: QuotedItem[] = [];
  const otherQuantity: QuotedItem[] = [];

  for (const item of items) {
    const quote = quotePrice(item.terms, wanted);
    if (quote.kind === 'not_enough') continue;
    (quote.kind === 'other_quantity_only' ? otherQuantity : direct).push({ ...item, quote });
  }

  return { direct, otherQuantity };
}
