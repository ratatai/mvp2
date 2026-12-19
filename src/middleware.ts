/**
 * Middleware: locale routing plus Supabase session refresh.
 *
 * 1. Requests without a locale prefix are redirected to the visitor's
 *    remembered language, or to Lithuanian on a first visit.
 * 2. The Supabase auth cookie is refreshed on every request so Server
 *    Components always observe a valid session.
 * 3. Protected areas redirect anonymous visitors to the login page and
 *    remember where they were heading.
 */

import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

import {
  DEFAULT_LOCALE,
  LOCALES,
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE,
  REQUEST_LOCALE_HEADER,
  isLocale,
  matchLocale,
  type Locale,
} from '@/i18n/config';
import { isMissingPublicListing } from '@/lib/repositories/public-route';
import { categoryFromSlug, isProtectedPath } from '@/lib/routes';
import type { Database } from '@/lib/supabase/database.types';

const PUBLIC_FILE = /\.[^/]+$/;

function localeFromRequest(request: NextRequest) {
  const cookieLocale = request.cookies.get(LOCALE_COOKIE)?.value;
  if (isLocale(cookieLocale)) return cookieLocale;
  return matchLocale(request.headers.get('accept-language'));
}

function missingDocument(request: NextRequest, locale: Locale) {
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}/missing-public-route`;
  return NextResponse.rewrite(url, { request, status: 404 });
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // Never touch static assets, the Next.js internals or the auth callback.
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/auth/callback')
  ) {
    return NextResponse.next();
  }

  const segments = pathname.split('/').filter((segment) => segment.length > 0);
  const first = segments[0];

  // Global 404s have no route params. Forward the URL locale even for a
  // missing file under a locale prefix, which otherwise skips session refresh.
  if (isLocale(first)) {
    request.headers.set(REQUEST_LOCALE_HEADER, first);
  }
  const [, section, segment] = segments;
  const detail =
    segments.length === 3 && (section === 'skelbimai' || section === 'skelbimas');
  if (PUBLIC_FILE.test(pathname) && !detail) {
    return NextResponse.next({ request });
  }

  // ---- 1. Locale prefix ---------------------------------------------------
  if (!isLocale(first)) {
    const locale = localeFromRequest(request);
    const url = request.nextUrl.clone();
    url.pathname = `/${locale}${pathname === '/' ? '' : pathname}`;

    const redirect = NextResponse.redirect(url);
    redirect.cookies.set(LOCALE_COOKIE, locale, {
      maxAge: LOCALE_COOKIE_MAX_AGE,
      sameSite: 'lax',
      path: '/',
    });
    return redirect;
  }

  const locale = first;

  // Next's in-page notFound() can send an empty document until hydration.
  // Route missing documents through the global 404 without changing the URL.
  // Keep the normal boundary for client navigation, prefetch and mutations.
  const documentRequest =
    detail && segment !== undefined &&
    (request.method === 'GET' || request.method === 'HEAD') &&
    !request.headers.has('rsc') && !request.headers.has('next-router-prefetch');
  let slug: string | undefined;
  if (documentRequest) {
    try {
      slug = decodeURIComponent(segment);
    } catch {
      slug = '';
    }
  }
  const missingCategory =
    section === 'skelbimai' && slug !== undefined && categoryFromSlug(slug) === null;

  // ---- 2. Supabase session refresh ---------------------------------------
  let response = NextResponse.next({ request });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Without configuration the site still renders (and shows a clear error on
  // the pages that need data) instead of failing every request here.
  if (
    supabaseUrl === undefined ||
    supabaseAnonKey === undefined ||
    supabaseUrl.length === 0 ||
    supabaseAnonKey.length === 0
  ) {
    return missingCategory ? missingDocument(request, locale) : response;
  }

  const supabase = createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (
    missingCategory ||
    (section === 'skelbimas' && slug !== undefined &&
      (await isMissingPublicListing(supabase, slug)))
  ) {
    const missing = missingDocument(request, locale);
    for (const cookie of response.cookies.getAll()) missing.cookies.set(cookie);
    response = missing;
  }

  // Keep the language cookie in sync with the URL the visitor actually uses.
  if (request.cookies.get(LOCALE_COOKIE)?.value !== locale) {
    response.cookies.set(LOCALE_COOKIE, locale, {
      maxAge: LOCALE_COOKIE_MAX_AGE,
      sameSite: 'lax',
      path: '/',
    });
  }

  // ---- 3. Protected routes ------------------------------------------------
  // A public detail slug can itself be named "mano" or "naujas-skelbimas".
  if (user === null && !detail && isProtectedPath(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = `/${locale}/prisijungti`;
    url.search = `?next=${encodeURIComponent(`${pathname}${search}`)}`;
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    '/:locale(lt|ru|en)/:path*',
    /*
     * Everything except static files and image optimisation, so that the
     * locale redirect and the session refresh apply to real pages only.
     */
    '/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};

export const LOCALE_LIST = LOCALES;
export const FALLBACK_LOCALE = DEFAULT_LOCALE;
