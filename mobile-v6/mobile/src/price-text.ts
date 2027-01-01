import type { PriceQuote } from '@/domain/pricing';
import { interpolate } from '@/i18n';
import type { Locale } from '@/i18n/config';
import { formatPrice } from '@/lib/format';

import type { MobileStrings } from './i18n/strings';

export function priceText(quote: PriceQuote, locale: Locale, m: MobileStrings) {
  if (quote.kind === 'not_enough') {
    return { primary: interpolate(m.inStock, { n: quote.available }), note: null };
  }
  return {
    primary: interpolate(m.perItem, { price: formatPrice(quote.perItem, locale) }),
    note:
      quote.kind === 'other_quantity_only'
        ? interpolate(m.onlyWholeNote, { wanted: quote.wanted, n: quote.quantity })
        : null,
  };
}
