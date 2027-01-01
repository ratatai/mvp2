/**
 * Demo data for the buyer prototype. Nothing here is read from or written to
 * any Supabase project.
 *
 * Rows have exactly the shape of `public.listings` and `public.listing_images`
 * (src/lib/supabase/database.types.ts) so that they go through the same
 * mapper and the same Zod validation as real rows.
 * Prices are in EUR per item, including offers sold only as a pair or set.
 */
import type { ListingImageRow, ListingRow } from '@/lib/supabase/database.types';

const DEMO_USER = '00000000-0000-4000-8000-000000000001';

type Photo = 'set' | 'tread' | 'sidewall' | 'dot' | 'stack';

interface Seed {
  readonly n: number;
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly condition: 'new' | 'used';
  readonly price: number;
  readonly quantity: number;
  readonly city: string;
  readonly day: string;
  readonly specs: Record<string, string | number | boolean>;
  readonly photos: readonly Photo[];
}

const winter235 = { width: 235, aspect_ratio: 55, diameter: 18, season: 'winter' } as const;

const SEEDS: readonly Seed[] = [
  {
    n: 1,
    slug: 'demo-michelin-x-ice-north-4-235-55-r18',
    title: 'Michelin X-Ice North 4 235/55 R18',
    description: 'Žieminės padangos, naudotos du sezonus. Parduodu ir po vieną, ir poromis.',
    condition: 'used',
    price: 60,
    quantity: 4,
    city: 'Vilnius',
    day: '2026-12-21',
    specs: { brand: 'Michelin', model: 'X-Ice North 4', ...winter235, tread_depth: 6.5, manufacturing_year: 2023, dot: '3523', load_index: 104, speed_index: 'T', xl: true, studded: true, sale_unit: 'single' },
    photos: ['set', 'tread', 'sidewall', 'dot', 'stack'],
  },
  {
    n: 2,
    slug: 'demo-nokian-hakkapeliitta-r5-235-55-r18',
    title: 'Nokian Hakkapeliitta R5 235/55 R18 komplektas',
    description: 'Keturių padangų komplektas, parduodamas tik visas. Protektorius tolygus.',
    condition: 'used',
    price: 65,
    quantity: 4,
    city: 'Vilnius',
    day: '2026-12-23',
    specs: { brand: 'Nokian', model: 'Hakkapeliitta R5', ...winter235, tread_depth: 7, manufacturing_year: 2022, load_index: 104, speed_index: 'R', xl: true, sale_unit: 'set' },
    photos: ['stack', 'tread', 'sidewall'],
  },
  {
    n: 3,
    slug: 'demo-continental-vikingcontact-7-235-55-r18',
    title: 'Continental VikingContact 7 235/55 R18 pora',
    description: 'Dvi naujos padangos, liko nuo komplekto.',
    condition: 'new',
    price: 145,
    quantity: 2,
    city: 'Vilnius',
    day: '2026-12-24',
    specs: { brand: 'Continental', model: 'VikingContact 7', ...winter235, tread_depth: 8.5, manufacturing_year: 2025, dot: '2225', load_index: 104, speed_index: 'T', xl: true, sale_unit: 'pair' },
    photos: ['sidewall', 'tread', 'dot'],
  },
  {
    // The older listing also stores its price per tyre.
    n: 4,
    slug: 'demo-goodyear-ultragrip-235-55-r18-senas',
    title: 'Goodyear UltraGrip Performance+ 235/55 R18',
    description: 'Parduodamas visas keturių padangų komplektas.',
    condition: 'used',
    price: 35,
    quantity: 4,
    city: 'Vilnius',
    day: '2026-11-02',
    specs: { brand: 'Goodyear', model: 'UltraGrip Performance+', ...winter235, tread_depth: 5, manufacturing_year: 2021, sale_unit: 'set' },
    photos: ['set', 'tread'],
  },
  {
    n: 5,
    slug: 'demo-yokohama-iceguard-235-55-r18',
    title: 'Yokohama iceGUARD iG65 235/55 R18',
    description: 'Šešios padangos iš sandėlio, galima pirkti dalimis.',
    condition: 'used',
    price: 50,
    quantity: 6,
    city: 'Vilnius',
    day: '2026-12-19',
    specs: { brand: 'Yokohama', model: 'iceGUARD iG65', ...winter235, tread_depth: 6, manufacturing_year: 2022, studded: true, sale_unit: 'single' },
    photos: ['stack', 'set', 'tread'],
  },
  {
    // Only one tyre: must disappear when the buyer asks for two.
    n: 6,
    slug: 'demo-pirelli-sottozero-3-235-55-r18',
    title: 'Pirelli Winter Sottozero 3 235/55 R18 viena',
    description: 'Viena padanga, tinka kaip atsarginė.',
    condition: 'used',
    price: 45,
    quantity: 1,
    city: 'Vilnius',
    day: '2026-12-22',
    specs: { brand: 'Pirelli', model: 'Winter Sottozero 3', ...winter235, tread_depth: 5.5, sale_unit: 'single' },
    photos: ['sidewall', 'tread'],
  },
  {
    // Right size, wrong city.
    n: 7,
    slug: 'demo-bridgestone-blizzak-235-55-r18-kaunas',
    title: 'Bridgestone Blizzak LM005 235/55 R18',
    description: 'Dvi padangos Kaune.',
    condition: 'used',
    price: 70,
    quantity: 2,
    city: 'Kaunas',
    day: '2026-12-20',
    specs: { brand: 'Bridgestone', model: 'Blizzak LM005', ...winter235, tread_depth: 6, sale_unit: 'pair' },
    photos: ['set', 'tread'],
  },
  {
    // Right size and city, wrong season.
    n: 8,
    slug: 'demo-michelin-primacy-4-235-55-r18-vasarines',
    title: 'Michelin Primacy 4 235/55 R18 vasarinės',
    description: 'Vasarinės padangos, keturios.',
    condition: 'used',
    price: 55,
    quantity: 4,
    city: 'Vilnius',
    day: '2026-12-18',
    specs: { brand: 'Michelin', model: 'Primacy 4', width: 235, aspect_ratio: 55, diameter: 18, season: 'summer', tread_depth: 6, sale_unit: 'single' },
    photos: ['set', 'tread'],
  },
  {
    // Neighbouring size.
    n: 9,
    slug: 'demo-hankook-winter-icept-225-55-r18',
    title: 'Hankook Winter i*cept evo3 225/55 R18',
    description: 'Kitas dydis: 225/55 R18.',
    condition: 'used',
    price: 50,
    quantity: 4,
    city: 'Vilnius',
    day: '2026-12-17',
    specs: { brand: 'Hankook', model: 'Winter i*cept evo3', width: 225, aspect_ratio: 55, diameter: 18, season: 'winter', tread_depth: 6.5, sale_unit: 'single' },
    photos: ['set', 'tread'],
  },
];

function listingId(n: number): string {
  return `00000000-0000-4000-8000-${String(1000 + n).padStart(12, '0')}`;
}

export const DEMO_ROWS: readonly ListingRow[] = SEEDS.map((seed) => {
  const at = `${seed.day}T09:00:00.000Z`;
  return {
    id: listingId(seed.n),
    user_id: DEMO_USER,
    category: 'padangos',
    title: seed.title,
    description: seed.description,
    condition: seed.condition,
    price: seed.price,
    currency: 'EUR',
    quantity: seed.quantity,
    country: 'LT',
    city: seed.city,
    area: null,
    specs: seed.specs,
    status: 'active',
    moderation_status: 'approved',
    slug: seed.slug,
    created_at: at,
    updated_at: at,
    published_at: at,
  };
});

/** `demo://<name>` stands in for a Storage URL; see demo/images.ts. */
export const DEMO_IMAGE_ROWS: readonly ListingImageRow[] = SEEDS.flatMap((seed) =>
  seed.photos.map((photo, position) => ({
    id: `00000000-0000-4000-9000-${String(seed.n * 100 + position).padStart(12, '0')}`,
    listing_id: listingId(seed.n),
    storage_path: `demo/${seed.n}/${photo}.jpg`,
    public_url: `demo://${photo}`,
    position,
    is_primary: position === 0,
    created_at: `${seed.day}T09:00:00.000Z`,
  }))
);
