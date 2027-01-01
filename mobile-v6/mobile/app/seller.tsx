import { useLocalSearchParams, useRouter } from 'expo-router';
import { Text } from 'react-native';
import { Page, ui, Button } from '~/ui';
import { Cards } from '~/sections';
import { useMarket } from '~/store';
import { useLocale } from '~/i18n/locale';
import { points } from '~/points';
export default function Seller() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { catalog, items, state, t } = useMarket();
  const { dict, m } = useLocale();
  const router = useRouter();
  const item = items.find((i) => i.listing.slug === slug);
  if (!item) return <Page><Text style={ui.title}>{t('Объявление недоступно','Skelbimas nepasiekiamas','Listing unavailable')}</Text></Page>;
  const own = slug.startsWith('local-');
  const city = item.listing.city;
  const point = points.find((p) => p.city === city);
  const list = catalog.filter((i) =>
    own
      ? i.listing.slug.startsWith('local-')
      : !i.listing.slug.startsWith('local-') && i.listing.city === city,
  );
  return (
    <Page>
      <Text style={ui.title}>{own ? state.name : dict.listing.seller + ' · ' + city}</Text>
      <Text style={ui.text}>{m.demoBanner}</Text>
      {!own && point && (
        <Text style={ui.strong}>
          ★ {point.score} / 5 · {point.reviews} {t('оценок', 'įvertinimų', 'ratings')}
        </Text>
      )}
      {!own && (
        <Button
          label={t('Написать', 'Rašyti', 'Message')}
          press={() => router.push({ pathname: '/chat', params: { slug } })}
        />
      )}
      <Text style={ui.strong}>
        {dict.nav.catalog} · {list.length}
      </Text>
      <Cards list={list} />
    </Page>
  );
}
