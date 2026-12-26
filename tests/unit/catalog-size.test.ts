import { createClient } from '@supabase/supabase-js';
import { expect, it, vi } from 'vitest';
import { parseFilters } from '@/domain/filters';
import { fetchPublicListings } from '@/lib/repositories/listings';

vi.mock('@/lib/supabase/server', () => ({ createSupabaseServerClient: () => client }));

// Inspect the SDK's request, without connecting to a database.
let params: URLSearchParams;
const client = createClient('http://127.0.0.1:54321', 'synthetic', {
  global: {
    fetch: async (input) => {
      params = new URL(String(input)).searchParams;
      return Response.json([]);
    },
  },
});

async function search(query: string) {
  const result = await fetchPublicListings(parseFilters(new URLSearchParams(query)));
  expect(result.ok).toBe(true);
  return params;
}

it('matches the entire home size on a tyre or the tyre of a complete wheel', async () => {
  const request = await search('width=325&aspectRatio=35&diameter=20');
  expect(request.get('or')).toBe(
    '(and(specs->width.eq.325,specs->aspect_ratio.eq.35,specs->diameter.eq.20),' +
    'and(specs->tire->width.eq.325,specs->tire->aspect_ratio.eq.35,specs->tire->diameter.eq.20))'
  );
});

it('keeps a diameter-only search inclusive of rims and combines it with text', async () => {
  const request = await search('diameter=18&q=Michelin');
  expect(request.getAll('or')).toHaveLength(2);
  expect(request.getAll('or')).toContain('(specs->diameter.eq.18,specs->tire->diameter.eq.18)');
});

it('preserves both ET bounds and the nested tyre size on the wheel route', async () => {
  const request = await search('category=komplektiniai_ratai&width=405&etMin=-10&etMax=35');
  expect(request.getAll('specs->rim->et')).toEqual(['gte.-10', 'lte.35']);
  expect(request.get('specs->tire->width')).toBe('eq.405');
  expect(request.has('or')).toBe(false);
});
