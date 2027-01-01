import { Nav, Section, Garage } from '~/sections';
import { useMarket } from '~/store';
import { Categories, CompareButton, Button, Field, ui } from '~/ui';
import { applySizeInput } from '~/size-input';
import type { ListingCategory } from '@/domain/canonical';
import { Scan } from '~/scan';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Image,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TIRE_SEASONS, type TireSeason } from '@/domain/canonical';
import { filtersToSearchParams, parseFilters, type CatalogFilters } from '@/domain/filters';
import { formatTireSize } from '@/domain/listing.validation';
import { interpolate } from '@/i18n';
import { LOCALES, LOCALE_SHORT_LABELS } from '@/i18n/config';

import { ListingCard } from '~/components/ListingCard';
import { Chips } from '~/components/Chips';
import { SizeFields } from '~/components/SizeFields';
import { applyFilters, splitByAvailability } from '~/demo/catalog';
import { useLocale } from '~/i18n/locale';
import { EMPTY_SIZE, type SizeValue } from '~/size-input';
import { colors, radius } from '~/theme';

const QUANTITIES = [1, 2, 4] as const;

/** Builds filters through the shared parser, so out-of-range input is dropped the same way as on the web. */
function toFilters(
  size: SizeValue,
  quantity: number | null,
  city: string | null,
  season: TireSeason | null,
): CatalogFilters {
  const raw: Record<string, string> = { category: 'padangos' };
  if (size.width !== '') raw['width'] = size.width;
  if (size.aspectRatio !== '') raw['aspectRatio'] = size.aspectRatio;
  if (size.diameter !== '') raw['diameter'] = size.diameter;
  if (quantity !== null) raw['quantity'] = String(quantity);
  if (city !== null) raw['city'] = city;
  if (season !== null) raw['season'] = season;
  return parseFilters(raw);
}

export default function SearchScreen() {
  const router = useRouter();
  const { locale, setLocale, dict, m } = useLocale();

  const { t, catalog, state: marketState } = useMarket();
  const [tab, change] = useState(0);
  const [category, choose] = useState<ListingCategory>('padangos');
  const [pcd, setPcd] = useState(''),
    [et, setEt] = useState(''),
    [cb, setCb] = useState(''),
    [query, setQuery] = useState('');
  const [garage, showGarage] = useState(false);
  const cities = Array.from(new Set(catalog.map((i) => i.listing.city)));
  const hasTire = category !== 'ratlankiai';
  const [size, setSize] = useState<SizeValue>(EMPTY_SIZE);
  const [pasted, setPasted] = useState<string | null>(null);
  const [quantity, setQuantity] = useState<number | null>(null);
  const [city, setCity] = useState<string | null>(null);
  const [season, setSeason] = useState<TireSeason | null>(null);

  const [tread, setTread] = useState<number | null>(null);
  const [year, setYear] = useState<number | null>(null);
  const [budget, setBudget] = useState('');
  const [expanded, setExpanded] = useState(false);
  const filters = useMemo(
    () => ({
      ...toFilters(size, quantity, city, season),
      category,
      q: query.trim() || undefined,
      pcd: pcd.trim().toLowerCase().replace(/х|×/g, 'x').replace(',', '.') || undefined,
      etMin: et.trim() ? Number(et) : undefined,
      etMax: et.trim() ? Number(et) : undefined,
      cb: cb.trim() ? Number(cb.replace(',', '.')) : undefined,
      priceMax: budget ? Number(budget) : undefined,
      treadDepthMin: tread ?? undefined,
      yearMin: year ?? undefined,
    }),
    [size, quantity, city, season, tread, year, budget, category, query, pcd, et, cb],
  );
  const { direct, otherQuantity } = useMemo(
    () => splitByAvailability(applyFilters(catalog, filters), filters.quantity),
    [filters, catalog],
  );
  const count = direct.length + otherQuantity.length;
  const selected = [
    { label: query, clear: () => setQuery('') },
    { label: quantity && interpolate(m.pieces, { n: quantity }), clear: () => setQuantity(null) },
    { label: city, clear: () => setCity(null) },
    { label: season && dict.season[season], clear: () => setSeason(null) },
    { label: budget && '≤ ' + budget + ' €', clear: () => setBudget('') },
    {
      label: tread && '≥ ' + tread + (locale === 'ru' ? ' мм' : ' mm'),
      clear: () => setTread(null),
    },
    { label: year && String(year) + '+', clear: () => setYear(null) },
  ].filter((option) => option.label);
  const active = selected.length;

  function reset() {
    Keyboard.dismiss();
    setSize(EMPTY_SIZE);
    setQuery('');
    setPcd('');
    setEt('');
    setCb('');
    showGarage(false);
    setPasted(null);
    setQuantity(null);
    setCity(null);
    setSeason(null);
    setTread(null);
    setYear(null);
    setBudget('');
    setExpanded(false);
  }

  const open = () => {
    const params = Object.fromEntries(filtersToSearchParams(filters).entries());
    router.push({ pathname: '/results', params });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
      <View style={{ flex: 1, display: tab === 0 ? 'flex' : 'none' }}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <View style={styles.header}>
            <Image
              accessibilityLabel="RATATAI"
              source={require('../assets/logo.png')}
              style={styles.mark}
              resizeMode="contain"
            />
            <Pressable onPress={() => router.push('/map')} style={styles.action}>
              <Text style={styles.toggle}>⌖ {t('Карта', 'Žemėlapis', 'Map')}</Text>
            </Pressable>
            <View style={styles.locales}>
              {LOCALES.map((code) => (
                <Pressable
                  key={code}
                  testID={`locale-${code}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: code === locale }}
                  onPress={() => setLocale(code)}
                  style={[styles.locale, code === locale && styles.localeSelected]}
                >
                  <Text style={styles.localeText}>{LOCALE_SHORT_LABELS[code]}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          <Categories
            value={category}
            choose={(c) => {
              if (c !== category) {
                reset();
                choose(c);
              }
            }}
          />
          <View style={styles.card}>
            {hasTire ? (
              <>
                <SizeFields
                  value={size}
                  onChange={(value) => {
                    setSize(value);
                    setPasted(null);
                  }}
                  onPasted={(value) =>
                    setPasted(
                      formatTireSize({
                        width: Number(value.width),
                        aspect_ratio: Number(value.aspectRatio),
                        diameter: Number(value.diameter),
                      }),
                    )
                  }
                  labels={{
                    width: dict.filters.width,
                    aspectRatio: dict.filters.aspectRatio,
                    diameter: dict.filters.diameter,
                  }}
                />
                <Text testID="paste-status" style={[styles.hint, pasted !== null && styles.hintOk]}>
                  {pasted === null ? m.pasteHint : interpolate(m.pasteDone, { size: pasted })}
                </Text>

                <View style={ui.row}>
                  <Button
                    label={t('Мой авто', 'Mano auto', 'My car')}
                    press={() => showGarage(!garage)}
                  />
                  <Scan
                    done={(value) => {
                      setSize(applySizeInput(EMPTY_SIZE, 'width', value).value);
                      setPasted(value);
                    }}
                  />
                </View>
                {garage && (
                  <Garage
                    choose={(value) => {
                      setSize(applySizeInput(EMPTY_SIZE, 'width', value).value);
                      setPasted(value);
                      showGarage(false);
                    }}
                  />
                )}
              </>
            ) : (
              <Field
                label={dict.filters.diameter}
                value={size.diameter}
                inputMode="numeric"
                placeholder="18"
                maxLength={2}
                onChangeText={(diameter) => setSize({ ...EMPTY_SIZE, diameter })}
              />
            )}
            {category !== 'padangos' && (
              <View style={ui.row}>
                <View style={{ flex: 1.6 }}>
                  <Field label="PCD" placeholder="5x112" value={pcd} onChangeText={setPcd} />
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="ET" value={et} placeholder="39" onChangeText={setEt} />
                </View>
                <View style={{ flex: 1.2 }}>
                  <Field label="CB" value={cb} placeholder="66.6" onChangeText={setCb} />
                </View>
              </View>
            )}
            <View style={styles.header}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded }}
                style={styles.action}
                onPress={() => {
                  Keyboard.dismiss();
                  setExpanded(!expanded);
                }}
              >
                <Text style={styles.toggle}>
                  {dict.filters.title} {active > 0 ? '(' + active + ')' : ''} {expanded ? '−' : '+'}
                </Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={reset} style={styles.action}>
                <Text style={styles.reset}>{dict.filters.reset}</Text>
              </Pressable>
            </View>
            {!expanded && active > 0 && (
              <View style={styles.tags}>
                {selected.map(({ label, clear }) => (
                  <Pressable
                    key={label}
                    onPress={clear}
                    accessibilityRole="button"
                    accessibilityLabel={dict.filters.reset + ' ' + label}
                    style={styles.tag}
                  >
                    <Text style={styles.tagText}>{label} ×</Text>
                  </Pressable>
                ))}
              </View>
            )}
            {expanded && (
              <>
                <Field
                  label={t(
                    'Марка, модель или авто из описания',
                    'Markė, modelis arba automobilis',
                    'Brand, model or car in description',
                  )}
                  placeholder="Michelin, BMW, Audi Q5"
                  value={query}
                  onChangeText={setQuery}
                />
                <Text style={styles.section}>{m.quantityTitle}</Text>
                <Chips
                  testID="quantity"
                  value={quantity}
                  onChange={setQuantity}
                  options={[
                    { value: null, label: m.quantityAny },
                    ...QUANTITIES.map((n) => ({
                      value: n as number | null,
                      label: interpolate(m.pieces, { n }),
                    })),
                  ]}
                />

                <Text style={[styles.section, styles.gap]}>{dict.filters.city}</Text>
                <Chips
                  testID="city"
                  value={city}
                  onChange={setCity}
                  options={[
                    { value: null, label: m.cityAll },
                    ...cities.map((name) => ({ value: name as string | null, label: name })),
                  ]}
                />

                {hasTire && (
                  <>
                    {' '}
                    <Text style={[styles.section, styles.gap]}>{dict.filters.season}</Text>
                    <Chips
                      testID="season"
                      value={season}
                      onChange={setSeason}
                      options={[
                        { value: null, label: m.seasonAny },
                        ...TIRE_SEASONS.map((value) => ({
                          value: value as TireSeason | null,
                          label: dict.season[value],
                        })),
                      ]}
                    />
                  </>
                )}
                <View style={[styles.header, styles.gap]}>
                  <Text style={styles.section}>
                    {dict.filters.priceTo} ({interpolate(m.perItem, { price: '€' })})
                  </Text>
                  <TextInput
                    testID="price-limit"
                    accessibilityLabel={dict.filters.priceTo}
                    inputMode="numeric"
                    keyboardType="number-pad"
                    value={budget}
                    maxLength={6}
                    onChangeText={(value) => setBudget(value.replace(/[^0-9]/g, ''))}
                    style={styles.budget}
                    placeholder="—"
                    placeholderTextColor={colors.inkMuted}
                  />
                </View>
                {hasTire && (
                  <>
                    <Text style={[styles.section, styles.gap]}>{dict.filters.treadDepthFrom}</Text>
                    <Chips<number | null>
                      value={tread}
                      onChange={setTread}
                      options={[
                        { value: null, label: m.any },
                        ...[4, 5, 6, 7, 8].map((n) => ({ value: n, label: String(n) })),
                      ]}
                    />
                    <Text style={[styles.section, styles.gap]}>{dict.filters.yearFrom}</Text>
                    <Chips<number | null>
                      value={year}
                      onChange={setYear}
                      options={[
                        { value: null, label: m.any },
                        ...[2020, 2022, 2024, 2025].map((n) => ({ value: n, label: String(n) })),
                      ]}
                    />
                  </>
                )}
              </>
            )}
          </View>
          {count === 0 && (
            <View style={styles.card}>
              <Text style={styles.section}>{m.emptyTitle}</Text>
              <Text style={styles.reset}>{m.emptyHint}</Text>
            </View>
          )}
          <View style={styles.header}>
            {direct.length > 0 && (
              <Text style={styles.toggle}>
                {interpolate(dict.catalog.resultsCount, { count: direct.length })}
              </Text>
            )}
            {direct.length === 0 && otherQuantity.length > 0 && (
              <Text style={styles.toggle}>{m.onlyWholeTitle}</Text>
            )}
            <Text style={styles.demo}>{marketState.stockOnly ? t('Только мой склад · на устройстве','Tik mano prekės · įrenginyje','My stock only · on device') : m.demoBanner}</Text>
          </View>
          {(direct.length ? direct : otherQuantity).slice(0, 3).map((item) => (
            <ListingCard
              key={item.listing.id}
              item={item}
              onPress={() =>
                router.push({
                  pathname: '/listing/[slug]',
                  params: {
                    slug: item.listing.slug,
                    ...(quantity ? { quantity: String(quantity) } : {}),
                  },
                })
              }
            />
          ))}
        </ScrollView>

        <View style={styles.footer}>
          <CompareButton />
          <Pressable
            testID="search-submit"
            accessibilityRole="button"
            onPress={count ? open : reset}
            style={styles.submit}
          >
            <Text style={styles.submitText}>
              {count === 0
                ? m.allListings
                : otherQuantity.length
                  ? interpolate(m.showResults, { count: direct.length }) +
                    ' · ' +
                    m.other +
                    ' ' +
                    otherQuantity.length
                  : interpolate(m.showResults, { count })}
            </Text>
          </Pressable>
        </View>
      </View>
      {tab !== 0 && <Section tab={tab} change={change} />}
      <Nav tab={tab} change={change} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingTop: 4, gap: 12, paddingBottom: 24 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: {
    minHeight: 44,
    paddingHorizontal: 10,
    justifyContent: 'center',
    backgroundColor: '#292c33',
    borderRadius: 12,
  },
  tagText: { color: colors.ink, fontSize: 14 },
  budget: {
    minHeight: 44,
    width: 112,
    paddingHorizontal: 10,
    textAlign: 'right',
    fontSize: 17,
    backgroundColor: colors.bgAlt,
    color: colors.ink,
    borderRadius: 10,
    borderColor: colors.lineStrong,
    borderWidth: 1,
  },
  mark: { width: 68, height: 68 },
  action: { justifyContent: 'center', minHeight: 44 },
  toggle: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  reset: { color: colors.inkMuted, fontSize: 14 },
  locales: { flexDirection: 'row', gap: 2 },
  locale: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.line,
  },
  localeSelected: { borderColor: colors.brand, backgroundColor: colors.card },
  localeText: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  demo: {
    alignSelf: 'center',
    color: colors.warn,
    fontSize: 12,
    fontWeight: '700',
    borderWidth: 1,
    borderColor: colors.warn,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  category: { color: colors.ink, fontSize: 20, fontWeight: '800' },
  card: {
    padding: 14,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
  },
  section: { color: colors.ink, fontSize: 15, fontWeight: '700', marginBottom: 5 },
  gap: { marginTop: 10 },
  hint: { color: colors.inkMuted, fontSize: 12, marginTop: 8 },
  hintOk: { color: '#6ee7a0' },
  footer: {
    gap: 5,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  submit: {
    minHeight: 46,
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brand,
  },
  submitText: {
    textAlign: 'center',
    paddingHorizontal: 6,
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
  },
});
