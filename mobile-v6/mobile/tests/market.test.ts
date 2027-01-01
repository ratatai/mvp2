import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { importRows, makeListing, blank, catalogItem } from '~/market';
import { applyFilters } from '~/demo/catalog';
describe('seller inventory', () => {
  const csv = readFileSync('inventory.csv', 'utf8');
  it('imports all three categories with stable identifiers', () => {
    const items = importRows(csv);
    expect(items.map((l) => l.category)).toEqual(['padangos', 'ratlankiai', 'komplektiniai_ratai']);
    expect(importRows(csv).map((l) => l.id)).toEqual(items.map((l) => l.id));
  });
  it('narrows rim offers by car, PCD, diameter and ET', () => {
    const list = importRows(csv).map(catalogItem);
    expect(
      applyFilters(list, {
        page: 1,
        category: 'ratlankiai',
        q: 'E60',
        diameter: 18,
        pcd: '5x120',
        etMin: 20,
        etMax: 20,
        sort: 'newest',
      }),
    ).toHaveLength(1);
    expect(
      applyFilters(list, { page: 1, category: 'ratlankiai', pcd: '5x112', sort: 'newest' }),
    ).toHaveLength(0);
  });
  it('rejects a broken batch and inconsistent wheels', () => {
    expect(() => importRows(csv.replace(';40;', ';-1;'))).toThrow();
    expect(() => importRows(csv.replace('Audi;18;', 'Audi;20;'))).toThrow();
  });
  it('rejects odd quantities when sold in pairs', () => {
    expect(() =>
      makeListing(
        { ...blank, brand: 'BMW', size: '235/55 R18', quantity: '3', price: '35', sale: 'pair' },
        [],
        'test',
      ),
    ).toThrow();
  });
});
