import type { Locale } from '@/i18n/config';

const notices = {
  ru: ['Не переводите деньги продавцам.', 'RATATAI не принимает платежи. Не отправляйте предоплату на карту или счёт и не переходите по ссылкам для оплаты.'],
  lt: ['Neperveskite pinigų pardavėjams.', 'RATATAI nepriima mokėjimų. Nemokėkite avanso į kortelę ar sąskaitą ir neatidarykite mokėjimo nuorodų.'],
  en: ['Do not send money to sellers.', 'RATATAI does not accept payments. Never send deposits to a card or bank account or follow payment links.']
} as const;

export function PaymentNotice({locale, compact = false}: {locale:Locale; compact?:boolean}) {
  const [title, body] = notices[locale];
  return <div role="note" className={compact
    ? 'rounded-xl border border-amber-400/40 bg-amber-400/10 p-3 text-sm text-amber-100'
    : 'border-b border-amber-400/30 bg-[#302516] text-amber-100'}>
    <div className={compact ? '' : 'shell flex items-start justify-center gap-3 py-3 text-sm leading-5'}>
      {!compact && <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5 shrink-0 text-amber-300">
        <path d="M12 3 2 21h20L12 3Z" strokeLinejoin="round"/><path d="M12 9v5m0 2v2"/>
      </svg>}
      <p><strong className="text-amber-300">{title}</strong> {body}</p>
    </div>
  </div>;
}
