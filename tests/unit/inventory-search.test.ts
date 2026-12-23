import { expect, it } from 'vitest';
import { indexSpecs, matchesInventory } from '@/components/dashboard/inventory-search';

const rim = { brand: 'BBS', material: 'alloy' as const, diameter: 20, rim_width: 8.5, bolt_count: 5, pcd: '5x112', cb: 57.1, et: 41 };
const tire = { brand: 'Kleber', width: 375, aspect_ratio: 30, diameter: 20, season: 'winter' } as const;
const local = { 'rim.diameter': '20', 'rim.rim_width': '8.5', 'rim.pcd': '5x112',
  'rim.cb': '57.1', 'rim.et': '41', 'rim.model': 'CH-R', 'tire.dot': '0425' };

it.each(['R20', 'Р20', '8.5J', 'ET41', 'CB57.1', '5×112', '5x112 R20 ET41'])(
  'finds rims, complete wheels and local drafts by %s', query => {
    for (const specs of [rim, { tire, rim }, local]) {
      expect(matchesInventory('Vilnius ' + indexSpecs(specs), query)).toBe(true);
    }
  }
);
it('keeps dotted draft model and DOT searchable', () => {
  expect(matchesInventory(indexSpecs(local), 'CH-R 0425')).toBe(true);
});
it.each(['375/30 R20', '375/30R20', '3753020', 'Vilnius 375/30'])(
  'finds wide tyres by %s', query => {
    expect(matchesInventory('Vilnius ' + indexSpecs(tire), query)).toBe(true);
  }
);
it('keeps zero and signed offsets distinct', () => {
  expect(matchesInventory(indexSpecs({ ...rim, et: 0 }), 'ET0')).toBe(true);
  expect(matchesInventory(indexSpecs({ ...rim, et: -41 }), 'ET-41')).toBe(true);
  expect(matchesInventory(indexSpecs({ ...rim, et: -41 }), 'ET41')).toBe(false);
  expect(matchesInventory(indexSpecs(rim), 'ET-41')).toBe(false);
});
