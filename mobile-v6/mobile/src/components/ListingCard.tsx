import { Actions } from '../ui';
import { tireOf, rimOf } from '../market';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { sortImages } from '@/domain/listing.mapper';
import { formatTireSize } from '@/domain/listing.validation';
import { formatMeasure } from '@/lib/format';
import { interpolate } from '@/i18n';

import type { QuotedItem } from '../demo/catalog';
import { imageSource } from '../demo/images';
import { useLocale } from '../i18n/locale';
import { colors, radius } from '../theme';
import { PriceBlock } from './PriceBlock';

export function ListingCard({ item, onPress }: { item: QuotedItem; onPress: () => void }) {
  const { dict, m, locale } = useLocale();
  const { listing, quote } = item;
  const images = sortImages(listing.images);
  const tire = tireOf(listing);
  const rim = rimOf(listing);
  const title = tire && !rim ? [tire.brand, tire.model].filter(Boolean).join(' ') : listing.title;
  const details = [
    interpolate(m.pieces, { n: listing.quantity }),
    tire?.tread_depth != null
      ? formatMeasure(tire.tread_depth, locale === 'ru' ? 'мм' : 'mm', locale)
      : null,
    tire?.manufacturing_year,
    rim?.pcd,
    rim && 'ET' + rim.et,
    rim && 'CB ' + rim.cb,
    tire?.sale_unit && tire.sale_unit !== 'single' ? dict.saleUnit[tire.sale_unit] : null,
  ].filter(Boolean);

  return (
    <Pressable
      testID={`card-${listing.slug}`}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.72 }]}
    >
      <View style={styles.row}>
        <View style={styles.gallery}>
          {!images.length && <Text style={styles.summary}>RATATAI</Text>}
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            directionalLockEnabled
            nestedScrollEnabled
          >
            {images.map((image, index) => (
              <Pressable
                key={image.id}
                onPress={onPress}
                accessibilityLabel={title + ' ' + (index + 1)}
              >
                <Image
                  source={imageSource(image.public_url)}
                  style={styles.thumb}
                  resizeMode="cover"
                />
                {images.length > 1 && (
                  <Text style={styles.counter}>
                    {index + 1} / {images.length}
                  </Text>
                )}
              </Pressable>
            ))}
          </ScrollView>
        </View>
        <View style={styles.body}>
          <Text style={styles.title}>{title || listing.title}</Text>
          <Text style={styles.summary}>
            {rim ? rim.rim_width + 'J × ' + rim.diameter : tire && formatTireSize(tire)} ·{' '}
            {listing.city}
          </Text>
          <View style={styles.price}>
            <PriceBlock quote={quote} />
          </View>
          <Text style={styles.city}>
            {tire ? dict.season[tire.season] : rim?.brand} · {dict.condition[listing.condition]}
          </Text>
        </View>
      </View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          borderTopColor: colors.line,
          borderTopWidth: 1,
        }}
      >
        <View style={styles.facts}>
          {details.map((fact, index) => (
            <Text style={styles.fact} key={index}>
              {fact}
            </Text>
          ))}
        </View>
        <Actions slug={listing.slug} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  facts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    flex: 1,
    paddingVertical: 5,
  },
  fact: { color: '#cfD3dc', fontSize: 14, fontWeight: '600', fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  card: {
    gap: 8,
    padding: 12,
    paddingBottom: 2,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
  },
  thumb: { width: 104, height: 104, borderRadius: 12, backgroundColor: colors.bgAlt },
  gallery: {
    width: 104,
    height: 104,
    backgroundColor: colors.bgAlt,
    borderRadius: 12,
    overflow: 'hidden',
  },
  counter: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
    backgroundColor: '#000b',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 9,
  },
  body: { flex: 1, minWidth: 0 },
  title: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  summary: { color: colors.inkMuted, fontSize: 13, marginTop: 4 },
  price: { marginTop: 8 },
  city: { color: colors.inkMuted, fontSize: 13, marginTop: 6 },
});
