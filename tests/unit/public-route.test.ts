import { createClient } from '@supabase/supabase-js';
import { describe, expect, it, vi } from 'vitest';

import { isMissingPublicListing } from '@/lib/repositories/public-route';
import type { Database } from '@/lib/supabase/database.types';

function fixture(body: string, status = 200) {
  const request = vi.fn(async (_url: RequestInfo | URL) =>
    new Response(body, { status, headers: { 'Content-Type': 'application/json' } })
  );
  const client = createClient<Database>('http://127.0.0.1:54321', 'synthetic-only', {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: request },
  });
  return { client, request };
}

describe('public listing document lookup', () => {
  it('only considers active, approved listings and reads one id', async () => {
    const { client, request } = fixture('[]');
    expect(await isMissingPublicListing(client, 'missing-123')).toBe(true);
    expect(request).toHaveBeenCalledOnce();
    const url = new URL(String(request.mock.calls[0]?.[0]));
    expect(url.pathname).toBe('/rest/v1/listings');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      select: 'id', slug: 'eq.missing-123', status: 'eq.active',
      moderation_status: 'eq.approved', limit: '1',
    });
  });

  it.each([
    ['[{"id":"test"}]', 200],
    ['{"message":"unavailable"}', 503],
    ['{"message":"forbidden"}', 403],
    ['invalid response', 200],
  ] as const)('leaves %s to the normal route', async (body, status) => {
    const { client, request } = fixture(body, status);
    expect(await isMissingPublicListing(client, 'test')).toBe(false);
    expect(request).toHaveBeenCalledOnce();
  });

  it('does not turn network failures into missing listings', async () => {
    const { client, request } = fixture('[]');
    request.mockRejectedValue(new Error('offline'));
    expect(await isMissingPublicListing(client, 'test')).toBe(false);
    expect(request).toHaveBeenCalledOnce();
  });
});
