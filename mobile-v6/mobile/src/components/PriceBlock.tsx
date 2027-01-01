import { StyleSheet, Text, View } from 'react-native';

import type { PriceQuote } from '@/domain/pricing';

import { useLocale } from '../i18n/locale';
import { priceText } from '../price-text';
import { colors } from '../theme';

export function PriceBlock({
  quote,
  size = 'card',
  showNote = false,
}: {
  quote: PriceQuote;
  size?: 'card' | 'detail';
  showNote?: boolean;
}) {
  const { locale, m } = useLocale();
  const text = priceText(quote, locale, m);
  const big = size === 'detail';

  return (
    <View>
      <Text testID="price-primary" style={[styles.primary, big && styles.primaryBig]}>
        {text.primary}
      </Text>
      {showNote && text.note !== null && (
        <Text testID="price-note" style={styles.note}>
          {text.note}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  primary: { color: colors.ink, fontSize: 17, fontWeight: '800' },
  primaryBig: { fontSize: 26 },
  note: { color: colors.inkMuted, fontSize: 13, marginTop: 8, lineHeight: 18 },
});
