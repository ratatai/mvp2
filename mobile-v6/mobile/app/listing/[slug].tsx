import { useRouter } from 'expo-router';
import { useMarket } from '~/store';
import { Actions, CompareButton, Button, ui } from '~/ui';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { sortImages } from '@/domain/listing.mapper';
import { quotePrice } from '@/domain/pricing';
import { interpolate } from '@/i18n';
import { formatDate } from '@/lib/format';
import { listingSpecGroups } from '@/lib/spec-display';

import { FullscreenGallery } from '~/components/FullscreenGallery';
import { PriceBlock } from '~/components/PriceBlock';

import { imageSource } from '~/demo/images';
import { useLocale } from '~/i18n/locale';
import { colors, radius } from '~/theme';

export default function ListingScreen() {
  const { slug, quantity } = useLocalSearchParams<{ slug: string; quantity?: string }>();
  const { locale, dict, m } = useLocale();
  const { width } = useWindowDimensions();
  const [photo, setPhoto] = useState<number | null>(null);
  const { items, t, state } = useMarket();
  const router = useRouter();

  const item = typeof slug === 'string' ? items.find((i) => i.listing.slug === slug) : undefined;

  if (item === undefined) {
    return (
      <View style={[styles.root, styles.missing]}>
        <Stack.Screen options={{ title: '' }} />
        <Text testID="listing-missing" style={styles.title}>
          {m.listingMissing}
        </Text>
      </View>
    );
  }

  const { listing, terms } = item;
  const wanted = quantity === undefined ? undefined : Number.parseInt(quantity, 10);
  const quote = quotePrice(terms, wanted);
  const images = sortImages(listing.images);
  const groups = listingSpecGroups(listing, dict, locale);
  const photoHeight = Math.round(width * 0.75);

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ title: listing.city }} />
      <ScrollView contentContainerStyle={styles.content}>
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
          {images.map((image, index) => (
            <Pressable
              key={image.id}
              testID={`photo-${index}`}
              accessibilityRole="imagebutton"
              accessibilityLabel={m.openPhoto}
              onPress={() => setPhoto(index)}
            >
              <Image
                source={imageSource(image.public_url)}
                resizeMode="cover"
                style={{ width, height: photoHeight, backgroundColor: colors.bgAlt }}
              />
              <Text style={styles.badge}>
                {interpolate(m.photoCounter, { index: index + 1, total: images.length })}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.body}>
          <Text testID="listing-title" style={styles.title}>
            {listing.title}
          </Text>

          <View style={styles.card}>
            <PriceBlock quote={quote} size="detail" showNote />
            <Text style={styles.stock}>{interpolate(m.inStock, { n: listing.quantity })}</Text>
          </View>

          <View style={ui.row}>
            <Actions slug={listing.slug} />
            <CompareButton />
          </View>
          <Button
            label={
              (listing.slug.startsWith('local-')
                ? state.name
                : listing.city + ' · ' + m.demoBanner) + '  ›'
            }
            press={() => router.push({ pathname: '/seller', params: { slug } })}
          />
          {groups.map((group, index) => (
            <View key={group.title ?? `g${index}`} style={styles.card}>
              {group.title !== null && <Text style={styles.groupTitle}>{group.title}</Text>}
              {group.rows.map((row) => (
                <View key={row.label} style={styles.specRow}>
                  <Text style={styles.specLabel}>{row.label}</Text>
                  <Text style={styles.specValue}>{row.value}</Text>
                </View>
              ))}
            </View>
          ))}

          <View style={styles.card}>
            <Text style={styles.groupTitle}>{dict.listing.description}</Text>
            <Text style={styles.text}>{listing.description}</Text>
            <Text style={styles.meta}>
              {dict.listing.publishedAt}:{' '}
              {formatDate(listing.published_at ?? listing.created_at, locale)}
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.groupTitle}>{dict.listing.safetyTitle}</Text>
            <Text style={styles.text}>{dict.listing.safetyText}</Text>
          </View>
        </View>
      </ScrollView>

      {!listing.slug.startsWith('local-') && <SafeAreaView edges={['bottom']} style={styles.footer}>
        <Button
          primary
          label={t('Написать · демо', 'Rašyti · demo', 'Message · demo')}
          press={() => router.push({ pathname: '/chat', params: { slug } })}
        />
      </SafeAreaView>}

      <FullscreenGallery
        images={images}
        title={listing.title}
        initialIndex={photo ?? 0}
        visible={photo !== null}
        onClose={() => setPhoto(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  missing: { alignItems: 'center', justifyContent: 'center', padding: 24 },
  content: { paddingBottom: 24 },
  badge: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    overflow: 'hidden',
  },
  body: { padding: 16, gap: 12 },
  title: { color: colors.ink, fontSize: 21, fontWeight: '800' },
  card: {
    padding: 14,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
  },
  stock: { color: colors.inkMuted, fontSize: 13, marginTop: 6 },
  groupTitle: { color: colors.ink, fontSize: 15, fontWeight: '700', marginBottom: 8 },
  specRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 7,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  specLabel: { color: colors.inkMuted, fontSize: 14, flexShrink: 1 },
  specValue: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'right',
  },
  text: { color: colors.ink, fontSize: 14, lineHeight: 20 },
  meta: { color: colors.inkFaint, fontSize: 12, marginTop: 10 },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  demoCall: { color: colors.warn, fontSize: 13, marginBottom: 8, textAlign: 'center' },
  submit: {
    minHeight: 54,
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brand,
  },
  submitText: { color: '#ffffff', fontSize: 17, fontWeight: '800' },
});
