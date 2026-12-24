import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { Wallet } from '@/components/dashboard/wallet';
import { copy, money } from '@/components/dashboard/hub';

for (const locale of ['lt', 'ru', 'en'] as const) {
  it(`renders the empty ledger returned by market_hub in ${locale}`, () => {
    const html = renderToStaticMarkup(createElement(Wallet, { locale, balance: 0, entries: null }));
    expect(html).toContain(copy[locale].empty);
    expect(html).toContain(money(locale, 0));
    expect(html).toContain(copy[locale].disabled);
  });

  it(`keeps signed ledger amounts in ${locale}`, () => {
    const entries = [{ id: '1', date: '2026-12-24T10:00:00Z', reason: 'Test debit', amount: -120 }];
    const html = renderToStaticMarkup(createElement(Wallet, { locale, balance: 380, entries }));
    expect(html).not.toContain(copy[locale].empty);
    expect(html).toContain('Test debit');
    expect(html).toContain(money(locale, -120));
    expect(html).toContain(money(locale, 380));
  });
}
