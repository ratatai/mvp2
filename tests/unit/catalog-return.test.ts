import { describe, expect, it } from 'vitest';

import { parseFilters } from '@/domain/filters';
import { listingCatalogHref, listingCatalogQuery } from '@/lib/catalog-navigation';

const asPageParams = (query: string) => Object.fromEntries(new URLSearchParams(query));

describe('listing catalog return', () => {
  it('restores a general catalog search, including size, sort, and page', () => {
    const filters = 'width=235&aspectRatio=55&diameter=18&sort=price_asc&page=2';
    const query = listingCatalogQuery(parseFilters(asPageParams(filters)), false);
    expect(listingCatalogHref('ru', 'padangos', asPageParams(query))).toBe(`/ru/skelbimai?${filters}`);
  });

  it('keeps the catalog category in the path and preserves its filters', () => {
    const query = listingCatalogQuery(parseFilters({ category: 'komplektiniai_ratai', diameter: '18' }), true);
    expect(listingCatalogHref('lt', 'komplektiniai_ratai', asPageParams(query))).toBe('/lt/skelbimai/komplektiniai-ratai?diameter=18');
  });

  it('falls back to the listing category when no supported catalog context exists', () => {
    expect(listingCatalogHref('en', 'ratlankiai', {})).toBe('/en/skelbimai/ratlankiai');
    expect(listingCatalogHref('en', 'ratlankiai', { catalog: ['all'], page: '2' })).toBe('/en/skelbimai/ratlankiai');
  });
});
