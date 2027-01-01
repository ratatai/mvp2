import { Text, View, ScrollView } from 'react-native';
import { useMarket } from '~/store';
import { useLocale } from '~/i18n/locale';
import { Page, ui, Button } from '~/ui';
import { tireOf, rimOf } from '~/market';
import { formatTireSize } from '@/domain/listing.validation';
import { formatPrice } from '@/lib/format';
import { interpolate } from '@/i18n';
export default function Compare() {
  const { state, t, toggle, items } = useMarket();
  const { dict, m, locale } = useLocale();
  const selected = items.filter((i) => state.compare.includes(i.listing.slug));
  const hasRims = selected.some((i) => rimOf(i.listing));
  const hasTires = selected.some((i) => tireOf(i.listing));
  return (
    <Page>
      <Text style={ui.title}>{t('Сравнение', 'Palyginimas', 'Compare')}</Text>
      <Text style={ui.text}>
        {t('До трёх объявлений', 'Iki trijų skelbimų', 'Up to three listings')}
      </Text>
      <ScrollView horizontal contentContainerStyle={{ gap: 8 }}>
        {selected.map(({ listing: l }) => {
          const tire = tireOf(l),
            rim = rimOf(l);
          const values = [
            [dict.specs.size, tire ? formatTireSize(tire) : 'R' + rim?.diameter],
            [dict.filters.city, l.city],
            [dict.filters.condition, dict.condition[l.condition]],
            [dict.common.pieces, l.quantity],
            [dict.filters.season, tire && dict.season[tire.season]],
            [
              dict.specs.tread_depth,
              tire?.tread_depth != null
                ? String(tire.tread_depth).replace('.', locale === 'en' ? '.' : ',') +
                  (locale === 'ru' ? ' мм' : ' mm')
                : null,
            ],
            [dict.specs.manufacturing_year, tire?.manufacturing_year],
            ['PCD', rim?.pcd],
            ['ET', rim?.et],
            ['CB', rim?.cb],
          ].filter((_, index) => index < 4 || (index < 7 ? hasTires : hasRims));
          return (
            <View key={l.slug} style={[ui.box, { width: 168 }]}>
              <Text numberOfLines={3} style={[ui.strong, { height: 66, lineHeight: 21 }]}>
                {tire && !rim ? [tire.brand, tire.model].filter(Boolean).join(' ') : l.title}
              </Text>
              <Text style={[ui.strong, { height: 32 }]}>
                {interpolate(m.perItem, { price: formatPrice(l.price, locale) })}
              </Text>
              {values.map(([k, v]) => (
                <View key={k} style={{ height: 52 }}>
                  <Text style={[ui.text, { fontSize: 11 }]} numberOfLines={1}>
                    {k}
                  </Text>
                  <Text style={ui.strong}>{v ?? '—'}</Text>
                </View>
              ))}
              <Button label={dict.common.delete} press={() => toggle('compare', l.slug)} />
            </View>
          );
        })}
      </ScrollView>
    </Page>
  );
}
