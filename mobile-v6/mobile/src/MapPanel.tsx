import { View, Linking } from 'react-native';
import { Button, ui } from './ui';
import { points } from './points';
export default function MapPanel({ select }: { select: (city: string) => void }) {
  return (
    <View style={ui.row}>
      {points.map((p) => (
        <Button
          label={p.city + ' ↗'}
          key={p.city}
          press={() => {
            select(p.city);
            void Linking.openURL(
              'https://www.openstreetmap.org/#map=12/' + p.latitude + '/' + p.longitude,
            );
          }}
        />
      ))}
    </View>
  );
}
