import { useState } from 'react';
import { Text, View } from 'react-native';
import MapPanel from '~/MapPanel';
import { Page, ui, Button } from '~/ui';
import { Cards } from '~/sections';
import { useMarket } from '~/store';
import { points } from '~/points';
export default function MapScreen() {
  const { catalog, t } = useMarket();
  const [city, select] = useState('Vilnius');
  return (
    <Page>
      <Text style={ui.title}>{t('Карта продавцов', 'Pardavėjų žemėlapis', 'Seller map')}</Text>
      <Text style={ui.text}>
        {t(
          'Демо · точки показывают центры городов продавцов',
          'Demo · miestų centrai',
          'Demo · seller city centres',
        )}
      </Text>
      <MapPanel select={select} />
      <View style={ui.row}>
        {points.map((p) => (
          <Button
            key={p.city}
            label={p.city}
            primary={p.city === city}
            press={() => select(p.city)}
          />
        ))}
      </View>
      <Cards
        list={catalog.filter(
          (i) => i.listing.city === city && !i.listing.slug.startsWith('local-'),
        )}
      />
    </Page>
  );
}
