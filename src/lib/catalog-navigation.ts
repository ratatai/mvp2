import { isListingCategory, type ListingCategory } from '@/domain/canonical';
import {
  filtersToQueryString,
  filtersToSearchParams,
  parseFilters,
  type CatalogFilters,
} from '@/domain/filters';
import type { Locale } from '@/i18n/config';
import { routes } from '@/lib/routes';

/** Carry normalized filters from the catalog without accepting a return URL. */
export function listingCatalogQuery(filters: CatalogFilters, categoryPage: boolean): string {
  const category = categoryPage ? filters.category : undefined;
  const query = filtersToSearchParams(category ? { ...filters, category: undefined } : filters);
  query.set('catalog', category ?? 'all');
  return `?${query}`;
}

export function listingCatalogHref(
  locale: Locale,
  fallbackCategory: ListingCategory,
  params: Readonly<Record<string, string | readonly string[] | undefined>>,
): string {
  const origin = params.catalog;
  if (origin === 'all') return `${routes.catalog(locale)}${filtersToQueryString(parseFilters(params))}`;
  if (!isListingCategory(origin)) return routes.category(locale, fallbackCategory);

  const filters = { ...parseFilters(params), category: undefined };
  return `${routes.category(locale, origin)}${filtersToQueryString(filters)}`;
}
