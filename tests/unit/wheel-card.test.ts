import { expect, it } from 'vitest';

import type { Listing } from '@/domain/listing.contract';
import { getDictionary } from '@/i18n';
import { listingCardSummary } from '@/lib/spec-display';

const wheel = {
  id: 'wheel', slug: 'wheel', title: 'Wheel', description: '',
  condition: 'used', price: 100, currency: 'EUR', quantity: 4,
  country: 'LT', city: 'Vilnius', area: null, status: 'active',
  moderation_status: 'approved', created_at: '', updated_at: '',
  published_at: null, images: [], category: 'komplektiniai_ratai',
  specs: {
    tire: { brand: 'Test', width: 355, aspect_ratio: 30, diameter: 20, season: 'summer' },
    rim: { brand: 'Test', diameter: 20, rim_width: 12, bolt_count: 5,
      pcd: '5x112', cb: 66.6, et: 0, material: 'alloy' },
  },
} satisfies Listing;

it.each([
  ['lt', '7,5 mm'], ['ru', '7,5 мм'], ['en', '7.5 mm'],
] as const)('shows only supplied wheel tread depth in %s', (locale, depth) => {
  const dict = getDictionary(locale);
  const summary = ['355/30 R20', '5x112', dict.season.summer];
  expect(listingCardSummary(wheel, dict, locale)).toEqual(summary);
  const specs = { ...wheel.specs, tire: { ...wheel.specs.tire, tread_depth: 7.5 } };
  expect(listingCardSummary({ ...wheel, specs }, dict, locale)).toEqual([...summary, depth]);
});
