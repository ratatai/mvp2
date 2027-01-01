import { useMarket } from '~/store';
import { Button, CompareButton } from '~/ui';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { SectionList, StyleSheet, Text, View } from 'react-native';

import type { ListingSort } from '@/domain/canonical';
import { parseFilters } from '@/domain/filters';
import { formatTireSize } from '@/domain/listing.validation';
import { interpolate } from '@/i18n';

import { Chips } from '~/components/Chips';
import { ListingCard } from '~/components/ListingCard';
import { applyFilters, splitByAvailability, type QuotedItem } from '~/demo/catalog';
import { useLocale } from '~/i18n/locale';
import { colors } from '~/theme';

export default function ResultsScreen() {
  const { t, catalog, searchKey, watch, state } = useMarket();
  const router = useRouter();
  const params = useLocalSearchParams<Record<string, string>>();
  const { dict, m, locale } = useLocale();
  const [sort, setSort] = useState<ListingSort>('newest');

  // The route parameters are the filter state, parsed by the same function the
  // website uses for its query string.
  const filters = useMemo(() => ({ ...parseFilters(params), sort }), [params, sort]);

  const { direct, otherQuantity } = useMemo(
    () => splitByAvailability(applyFilters(catalog, filters), filters.quantity),
    [filters, catalog],
  );

  const query = searchKey(filters);
  const saved = !!state.watch[query];
  const total = direct.length;

  const title =
    filters.width !== undefined &&
    filters.aspectRatio !== undefined &&
    filters.diameter !== undefined
      ? formatTireSize({
          width: filters.width,
          aspect_ratio: filters.aspectRatio,
          diameter: filters.diameter,
        })
      : dict.category[filters.category ?? 'padangos'];
  const heading = [
    filters.q,
    filters.pcd,
    filters.etMin !== undefined ? 'ET' + filters.etMin : null,
    filters.cb ? 'CB' + filters.cb : null,
    filters.category === 'ratlankiai' && filters.diameter ? 'R' + filters.diameter : null,
    filters.quantity === undefined ? null : interpolate(m.pieces, { n: filters.quantity }),
    filters.city ?? null,
    filters.priceMax !== undefined ? '≤ ' + filters.priceMax + ' €' : null,
    filters.treadDepthMin ? '≥ ' + filters.treadDepthMin + (locale === 'ru' ? ' мм' : ' mm') : null,
    filters.yearMin ? String(filters.yearMin) + '+' : null,
    filters.season === undefined ? null : dict.season[filters.season],
  ]
    .filter((part): part is string => part !== null)
    .join(' · ');

  const sections: { title: string | null; data: readonly QuotedItem[] }[] = [];
  if (direct.length > 0) sections.push({ title: null, data: direct });
  if (otherQuantity.length > 0) sections.push({ title: m.onlyWholeTitle, data: otherQuantity });

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ title }} />
      <CompareButton />
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.listing.id}
        contentContainerStyle={styles.content}
        stickySectionHeadersEnabled={false}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListHeaderComponent={
          <View style={styles.header}>
            {!!heading && <Text style={styles.summary}>{heading}</Text>}
            <Text testID="results-count" style={styles.count}>
              {interpolate(dict.catalog.resultsCount, { count: total })}
            </Text>
            <Button
              label={
                saved
                  ? t('✓ Поиск сохранён', '✓ Paieška išsaugota', '✓ Search saved')
                  : t('Сохранить поиск', 'Išsaugoti paiešką', 'Save search')
              }
              press={() => watch(query, saved)}
            />
            <Chips
              testID="sort"
              value={sort}
              onChange={setSort}
              options={[
                { value: 'newest', label: m.recent },
                { value: 'price_asc', label: '€ ↑' },
                { value: 'price_desc', label: '€ ↓' },
              ]}
            />
          </View>
        }
        renderSectionHeader={({ section }) =>
          section.title === null ? null : (
            <Text testID="section-other-quantity" style={styles.section}>
              {section.title} ({section.data.length})
            </Text>
          )
        }
        renderItem={({ item }) => (
          <ListingCard
            item={item}
            onPress={() =>
              router.push({
                pathname: '/listing/[slug]',
                params: {
                  slug: item.listing.slug,
                  ...(filters.quantity === undefined ? {} : { quantity: String(filters.quantity) }),
                },
              })
            }
          />
        )}
        ListEmptyComponent={
          <View testID="results-empty" style={styles.empty}>
            <Text style={styles.emptyTitle}>{m.emptyTitle}</Text>
            <Text style={styles.emptyHint}>{m.emptyHint}</Text>
            <Text style={styles.emptyTitle} onPress={() => router.back()}>
              {dict.filters.title}
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 32 },
  header: { gap: 10, marginBottom: 12 },
  summary: { color: colors.ink, fontSize: 16, fontWeight: '600' },
  count: { color: colors.inkMuted, fontSize: 14 },
  separator: { height: 10 },
  section: {
    color: colors.inkMuted,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 20,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  empty: { paddingVertical: 48, alignItems: 'center', gap: 8 },
  emptyTitle: { color: colors.ink, fontSize: 17, fontWeight: '700', textAlign: 'center' },
  emptyHint: { color: colors.inkMuted, fontSize: 14, textAlign: 'center' },
});
