/**
 * The buyer scenario, end to end on demo data:
 * two winter 235/55 R18 tyres in Vilnius.
 */
import { describe, expect, it } from 'vitest';

import { filtersToSearchParams, parseFilters } from '@/domain/filters';
import { MOBILE_STRINGS } from '~/i18n/strings';
import { priceText } from '~/price-text';
import { applySizeInput, EMPTY_SIZE } from '~/size-input';
import {
  applyFilters,
  DEMO_CATALOG,
  DEMO_REJECTED,
  findBySlug,
  splitByAvailability,
} from '~/demo/catalog';
import { DEMO_ROWS } from '~/demo/rows';
import { quotePrice } from '@/domain/pricing';

const ru = MOBILE_STRINGS.ru;
const nbsp = (text: string) => text.replace(/[\u00a0\u202f]/g, ' ');

describe('demo data', () => {
  it('passes the website mapper and Zod validation without a single rejected row', () => {
    expect(DEMO_REJECTED).toEqual([]);
    expect(DEMO_CATALOG).toHaveLength(DEMO_ROWS.length);
  });

  it('uses demo slugs only, as supabase/seed.sql does', () => {
    for (const row of DEMO_ROWS) expect(row.slug.startsWith('demo-')).toBe(true);
  });
});

describe('size field', () => {
  it.each(['235/55 R18', '235/55ZR18', '2355518', 'R18 235/55', '235 55 18', '235/55 R18 104H XL'])(
    'spreads a pasted %s over the three fields',
    (text) => {
      const result = applySizeInput(EMPTY_SIZE, 'width', text);
      expect(result.pasted).toBe(true);
      expect(result.value).toEqual({ width: '235', aspectRatio: '55', diameter: '18' });
    },
  );

  it('accepts a paste into any of the three fields', () => {
    expect(applySizeInput(EMPTY_SIZE, 'diameter', '235/55 R18').value.width).toBe('235');
  });

  it('types digit by digit and reports when a field is full', () => {
    const a = applySizeInput(EMPTY_SIZE, 'width', '23');
    expect(a).toMatchObject({ pasted: false, complete: false, value: { width: '23' } });
    const b = applySizeInput(a.value, 'width', '235');
    expect(b).toMatchObject({ pasted: false, complete: true, value: { width: '235' } });
  });

  it('drops what is neither digits nor a size', () => {
    expect(applySizeInput(EMPTY_SIZE, 'width', 'abc').value.width).toBe('');
    expect(applySizeInput(EMPTY_SIZE, 'aspectRatio', '5x112').value.aspectRatio).toBe('51');
  });
});

describe('two winter 235/55 R18 in Vilnius', () => {
  const filters = parseFilters({
    category: 'padangos',
    width: '235',
    aspectRatio: '55',
    diameter: '18',
    season: 'winter',
    quantity: '2',
    city: 'Vilnius',
  });
  const found = applyFilters(DEMO_CATALOG, filters);
  const { direct, otherQuantity } = splitByAvailability(found, filters.quantity);
  const slugs = (items: readonly { listing: { slug: string } }[]) =>
    items.map((i) => i.listing.slug);

  it('round-trips through the same query string format as the website', () => {
    expect(filtersToSearchParams(filters).toString()).toBe(
      'category=padangos&city=Vilnius&quantity=2&width=235&aspectRatio=55&diameter=18&season=winter',
    );
  });

  it('keeps only the right size, season, city and quantity', () => {
    expect(slugs(found).sort()).toEqual(
      [
        'demo-continental-vikingcontact-7-235-55-r18',
        'demo-goodyear-ultragrip-235-55-r18-senas',
        'demo-michelin-x-ice-north-4-235-55-r18',
        'demo-nokian-hakkapeliitta-r5-235-55-r18',
        'demo-yokohama-iceguard-235-55-r18',
      ].sort(),
    );
  });

  it('drops the single tyre, the Kaunas pair, the summer set and the 225 size', () => {
    const all = slugs(found);
    expect(all).not.toContain('demo-pirelli-sottozero-3-235-55-r18');
    expect(all).not.toContain('demo-bridgestone-blizzak-235-55-r18-kaunas');
    expect(all).not.toContain('demo-michelin-primacy-4-235-55-r18-vasarines');
    expect(all).not.toContain('demo-hankook-winter-icept-225-55-r18');
  });

  it('city filter is case-insensitive, as ILIKE is on the server', () => {
    const lower = applyFilters(DEMO_CATALOG, { ...filters, city: 'vilnius' });
    expect(lower).toHaveLength(found.length);
  });

  it('puts the set that is not split into its own section', () => {
    expect(slugs(otherQuantity)).toEqual([
      'demo-nokian-hakkapeliitta-r5-235-55-r18',
      'demo-goodyear-ultragrip-235-55-r18-senas',
    ]);
    expect(direct).toHaveLength(3);
  });

  it('shows exactly one unit price for every quantity and language', () => {
    for (const locale of ['lt', 'ru', 'en'] as const) {
      for (const item of DEMO_CATALOG) {
        for (const wanted of [undefined, 1, 2, 4]) {
          const quote = quotePrice(item.terms, wanted);
          if (quote.kind === 'not_enough') continue;
          const text = priceText(quote, locale, MOBILE_STRINGS[locale]);
          expect(Object.keys(text).sort()).toEqual(['note', 'primary']);
          expect(text.primary.match(/€/g)).toHaveLength(1);
          expect(text.note ?? '').not.toContain('€');
        }
      }
    }
  });

  it('keeps the unit price when only a set is available', () => {
    const set = otherQuantity.find((i) => i.listing.price === 35)!;
    const text = priceText(set.quote, 'ru', ru);
    expect(nbsp(text.primary)).toBe('35 € за шт.');
    expect(text.note).toContain('4');
  });

  it('filters by tread and year together', () => {
    const items = applyFilters(DEMO_CATALOG, { ...filters, treadDepthMin: 6.5, yearMin: 2023 });
    expect(items.map((i) => i.listing.price).sort()).toEqual([145, 60]);
  });

  it('sorts by price per tyre regardless of sale quantity', () => {
    const cheapest = applyFilters(DEMO_CATALOG, { ...filters, sort: 'price_asc' });
    expect(slugs(cheapest)).toEqual([
      'demo-goodyear-ultragrip-235-55-r18-senas',
      'demo-yokohama-iceguard-235-55-r18',
      'demo-michelin-x-ice-north-4-235-55-r18',
      'demo-nokian-hakkapeliitta-r5-235-55-r18',
      'demo-continental-vikingcontact-7-235-55-r18',
    ]);
  });

  it('opens a listing by slug with photos for the gallery', () => {
    const item = findBySlug('demo-michelin-x-ice-north-4-235-55-r18');
    expect(item?.listing.images).toHaveLength(5);
    expect(item?.listing.images.filter((image) => image.is_primary)).toHaveLength(1);
    expect(quotePrice(item!.terms, 2)).toMatchObject({ kind: 'exact', total: 120 });
  });
});

describe('translations', () => {
  it('lt, ru and en have the same keys and placeholders', () => {
    const keys = Object.keys(MOBILE_STRINGS.lt).sort();
    const tokens = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort().join(',');
    for (const locale of ['ru', 'en'] as const) {
      expect(Object.keys(MOBILE_STRINGS[locale]).sort()).toEqual(keys);
      for (const key of keys as (keyof typeof MOBILE_STRINGS.lt)[]) {
        expect(tokens(MOBILE_STRINGS[locale][key])).toBe(tokens(MOBILE_STRINGS.lt[key]));
      }
    }
  });
});
