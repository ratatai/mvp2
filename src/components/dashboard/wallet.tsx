import React from 'react';
import type { Locale } from '@/i18n/config';
import { copy, money, type Entry } from './hub';

export type WalletData = { balance: number; entries: Entry[] | null };

export function Wallet({ locale, balance, entries: history }: WalletData & { locale: Locale }) {
  // market_hub uses jsonb_agg, which returns null for an empty ledger.
  const entries = history ?? [];
  const t = copy[locale];
  const stamp = (date: string) =>
    new Date(date).toLocaleString(locale, { dateStyle: 'short', timeStyle: 'short' });

  return (
    <>
      <div className="rounded-xl border border-brand/30 bg-brand/10 p-5">
        <p>{t.balance}</p>
        <strong className="my-2 block text-3xl tabular-nums">{money(locale, balance)}</strong>
        <p className="text-sm text-ink-muted">{t.disabled}</p>
      </div>
      <h3>{t.history}</h3>
      {!entries.length && <p className="py-6 text-ink-muted">{t.empty}</p>}
      {entries.map(e => (
        <div key={e.id} className="flex flex-wrap justify-between gap-2 border-t border-line pt-3">
          <span>{stamp(e.date)} · {e.reason}</span>
          <strong>{money(locale, e.amount)}</strong>
        </div>
      ))}
    </>
  );
}
