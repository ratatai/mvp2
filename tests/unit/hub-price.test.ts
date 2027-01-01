import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { ProductLink } from '@/components/dashboard/community';
import { getDictionary } from '@/i18n';
import { routes } from '@/lib/routes';

afterEach(() => { vi.unstubAllGlobals(); });

it.each(['lt', 'ru', 'en'] as const)('links to the listing without quoting an unverified hub amount in %s', locale => {
  vi.stubGlobal('React', React);
  const row = { item: 'a', title: 'Tyres', slug: 'tyres', city: 'Vilnius', price: 160 };
  const html = renderToStaticMarkup(React.createElement(ProductLink, { locale, row }));
  expect(html).toContain(routes.listing(locale, row.slug));
  expect(html).toContain(getDictionary(locale).form.checkPrice);
  expect(html).not.toContain('160');
});
