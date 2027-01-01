import type { Listing, RimSpecs, TireSpecs } from '@/domain/listing.contract';
import type { ListingCategory } from '@/domain/canonical';
import { parseListingDraft, formatTireSize } from '@/domain/listing.validation';
import { parsePastedTireSize } from '@/lib/search';
import { DEMO_CATALOG, type CatalogItem } from './demo/catalog';
import { stockValues } from './stock';
import Papa from 'papaparse';

export const categories: ListingCategory[] = ['padangos', 'ratlankiai', 'komplektiniai_ratai'];
export const pictures = ['demo://tire', 'demo://rim', 'demo://wheel'];
export function tireOf(l: Listing) {
  return l.category === 'padangos'
    ? l.specs
    : l.category === 'komplektiniai_ratai'
      ? l.specs.tire
      : null;
}
export function rimOf(l: Listing) {
  return l.category === 'ratlankiai'
    ? l.specs
    : l.category === 'komplektiniai_ratai'
      ? l.specs.rim
      : null;
}
export function catalogItem(listing: Listing): CatalogItem {
  return {
    listing,
    terms: {
      price: listing.price,
      quantity: listing.quantity,
      saleUnit: tireOf(listing)?.sale_unit ?? null,
    },
  };
}
export function imagesFor(uris: string[]) {
  return uris.map((public_url, position) => ({
    id: String(position),
    public_url,
    position,
    is_primary: position === 0,
    storage_path: public_url,
  }));
}
const wheel: TireSpecs = {
  brand: 'Continental',
  model: 'WinterContact',
  width: 235,
  aspect_ratio: 55,
  diameter: 18,
  season: 'winter',
  tread_depth: 7,
  manufacturing_year: 2024,
  sale_unit: 'set',
};
const rim: RimSpecs = {
  brand: 'Audi',
  diameter: 18,
  rim_width: 8,
  bolt_count: 5,
  pcd: '5x112',
  cb: 66.6,
  et: 39,
  material: 'alloy',
  fitment: 'Audi Q5',
};
const bmw: RimSpecs = {
  ...rim,
  brand: 'BMW',
  pcd: '5x120',
  cb: 72.6,
  et: 20,
  fitment: 'BMW 5 E60',
};
function example(id: string, r: RimSpecs, price: number, tire?: TireSpecs): Listing {
  const base = {
    ...DEMO_CATALOG[0]!.listing,
    id,
    slug: id,
    quantity: 4,
    price,
    city: 'Vilnius',
    condition: 'used' as const,
    title: r.brand + ' ' + (tire ? formatTireSize(tire) : 'R' + r.diameter) + ' · ' + r.pcd,
    description: r.brand + ' · ' + r.rim_width + 'J · ET' + r.et + ' · CB ' + r.cb,
    images: imagesFor(tire ? ['demo://wheel', 'demo://detail'] : ['demo://rim']),
  };
  return tire
    ? { ...base, category: 'komplektiniai_ratai', specs: { rim: r, tire } }
    : { ...base, category: 'ratlankiai', specs: r };
}
export const examples = [
  ...DEMO_CATALOG.map(({ listing }) => ({
    ...listing,
    images: imagesFor(['demo://tire', 'demo://detail', ...listing.images.map((i) => i.public_url)]),
  })),
  example('demo-audi', rim, 90),
  example('demo-bmw', bmw, 85),
  example('demo-q5', rim, 135, wheel),
  example('demo-bmw-set', bmw, 125, {
    ...wheel,
    width: 245,
    aspect_ratio: 40,
    season: 'summer',
    model: 'PremiumContact',
  }),
];
export type Fields = Record<string, string>;
export const blank: Fields = {
  category: 'padangos',
  condition: 'used',
  city: 'Vilnius',
  quantity: '4',
  season: 'winter',
  material: 'alloy',
  sale: 'single',
};
function numeric(s?: string) {
  return s?.trim() ? Number(s.replace(',', '.')) : NaN;
}
export function makeListing(f: Fields, photos: string[], id: string): Listing {
  const size = parsePastedTireSize(f.size || '');
  const tire = {
    ...size,
    brand: f.brand,
    model: f.model || undefined,
    season: f.season,
    sale_unit: f.sale,
    tread_depth: f.tread ? numeric(f.tread) : undefined,
    manufacturing_year: f.year ? numeric(f.year) : undefined,
  };
  const pcd = (f.pcd || '').replace(/\s/g, '').replace(/[Xх×]/, 'x').replace(',', '.');
  const rim = {
    brand: f.rimBrand,
    diameter: numeric(f.diameter),
    rim_width: numeric(f.j),
    pcd,
    bolt_count: Number(pcd.split('x')[0]),
    cb: numeric(f.cb),
    et: numeric(f.et),
    material: f.material,
    fitment: f.car || undefined,
  };
  const specs =
    f.category === 'padangos' ? tire : f.category === 'ratlankiai' ? rim : { tire, rim };
  const title = [
    f.category !== 'padangos' ? f.rimBrand : '',
    f.category === 'ratlankiai'
      ? 'R' + f.diameter
      : [f.brand, f.model, f.size].filter(Boolean).join(' '),
    f.category !== 'padangos' ? pcd : '',
  ]
    .filter(Boolean)
    .join(' ');
  if (!categories.includes(f.category as ListingCategory)) throw Error('category');
  if (f.category !== 'ratlankiai' && !size) throw Error('235/55 R18');
  if (
    f.category !== 'ratlankiai' &&
    ((f.sale === 'pair' && numeric(f.quantity) % 2 !== 0) ||
      (f.sale === 'set' && numeric(f.quantity) < 2))
  )
    throw Error('quantity');
  stockValues(f.price || '', f.quantity || '', f.category === 'ratlankiai' ? null : f.sale);
  const result = parseListingDraft({
    category: f.category,
    title,
    description: f.description || title + ' · ' + f.city + ' · ' + f.quantity + ' ×',
    specs,
    quantity: numeric(f.quantity),
    condition: f.condition,
    price: numeric(f.price),
    city: f.city,
  });
  if (!result.ok) throw Error(result.issues.join(', '));
  const now = new Date().toISOString();
  return {
    ...result.draft,
    id,
    slug: id,
    area: null,
    images: imagesFor(photos),
    country: 'LT',
    currency: 'EUR',
    created_at: now,
    updated_at: now,
    published_at: now,
    status: 'active',
    moderation_status: 'pending',
  } as Listing;
}
// Stable short slugs keep CSV descriptions and separators out of navigation URLs.
function rowId(fields: Fields) {
  const value = JSON.stringify(Object.entries(fields).sort());
  let a = 5381,
    b = 17;
  for (let i = 0; i < value.length; i++) {
    a = (Math.imul(a, 33) ^ value.charCodeAt(i)) >>> 0;
    b = (Math.imul(b, 65599) + value.charCodeAt(i)) >>> 0;
  }
  return a.toString(36) + '-' + b.toString(36);
}
export function importRows(csv: string) {
  if (csv.length > 500000 || encodeURIComponent(csv).replace(/%[0-9A-F]{2}/g,'x').length > 500000) throw Error('500 KB');
  const parsed = Papa.parse<Fields>(csv.trim(), {
    header: true,
    skipEmptyLines: 'greedy',
    delimitersToGuess: [';', ',', '\t'],
  });
  if (parsed.errors.length || !parsed.data.length || parsed.data.length > 100)
    throw Error('CSV · 1–100');
  return parsed.data.map((row, index) => {
    if (!row.quantity?.trim() || !row.price?.trim()) throw Error('#' + (index + 2) + ' · price / quantity');
    const f = { ...blank, ...Object.fromEntries(Object.entries(row).filter(([, v]) => v?.trim())) };
    try {
      return makeListing(f, [], 'local-csv-' + rowId(f));
    } catch (e) {
      throw Error('#' + (index + 2) + ' · ' + String(e));
    }
  });
}
