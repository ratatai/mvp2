import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LOCALES, LOCALE_COOKIE } from '@/i18n/config';
import { middleware } from '@/middleware';

vi.mock('@/lib/repositories/public-route', () => ({
  isMissingPublicListing: async () => true,
}));

vi.mock('@supabase/ssr', () => ({
  createServerClient: (_url: string, _key: string, { cookies }: {
    cookies: { setAll: (items: { name: string; value: string }[]) => void };
  }) => ({
    auth: {
      async getUser() {
        cookies.setAll([{ name: 'test-refresh', value: 'renewed' }]);
        return { data: { user: null } };
      },
    },
  }),
}));

describe('public document routing', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'http://127.0.0.1:54321');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'synthetic-only');
  });
  afterEach(() => { vi.unstubAllEnvs(); });

  it.each(LOCALES)('keeps the locale and refreshed cookies on a %s category 404', async (locale) => {
    const request = new NextRequest(`http://localhost/${locale}/skelbimai/unknown`);
    request.cookies.set(LOCALE_COOKIE, locale === 'lt' ? 'ru' : 'lt');
    const response = await middleware(request);
    expect(response.status).toBe(404);
    expect(response.cookies.get(LOCALE_COOKIE)?.value).toBe(locale);
    expect(response.cookies.get('test-refresh')?.value).toBe('renewed');
  });

  it.each(['mano', 'naujas-skelbimas'])('treats %s as a public slug, not a login gate', async (slug) => {
    const response = await middleware(new NextRequest(`http://localhost/ru/skelbimas/${slug}`));
    expect(response.status).toBe(404);
    expect(response.headers.has('location')).toBe(false);
  });

  it.each(['mano/profilis', 'naujas-skelbimas'])('still protects /lt/%s', async (path) => {
    const response = await middleware(new NextRequest(`http://localhost/lt/${path}`));
    const target = new URL(response.headers.get('location') ?? '');
    expect(target.pathname).toBe('/lt/prisijungti');
    expect(target.searchParams.get('next')).toBe(`/lt/${path}`);
  });
});
