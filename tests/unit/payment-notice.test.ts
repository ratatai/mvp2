import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import LocaleLayout from '@/app/[locale]/layout';

vi.mock('next/font/google', () => ({
  Inter: () => ({ variable: 'body' }),
  Sora: () => ({ variable: 'display' }),
}));
vi.mock('@/components/layout/header', () => ({ Header: () => null }));
vi.mock('@/components/layout/footer', () => ({ Footer: () => null }));

afterEach(() => vi.unstubAllGlobals());

const notices = {
  lt: 'Neperveskite pinigų pardavėjams.',
  ru: 'Не переводите деньги продавцам.',
  en: 'Do not send money to sellers.',
} as const;

for (const locale of ['lt', 'ru', 'en'] as const) {
  it(`warns against transfers before page content in ${locale}`, async () => {
    vi.stubGlobal('React', React);
    const layout = await LocaleLayout({ params: Promise.resolve({ locale }), children: 'Page body' });
    const html = renderToStaticMarkup(layout);
    expect(html).toContain(notices[locale]);
    expect(html.match(/role="note"/g)).toHaveLength(1);
    expect(html.indexOf(notices[locale])).toBeLessThan(html.indexOf('Page body'));
    expect(html).toContain(`lang="${locale}"`);
  });
}
