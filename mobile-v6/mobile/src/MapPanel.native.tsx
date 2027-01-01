import MapView, { Marker } from 'react-native-maps';
import { points } from './points';
export default function MapPanel({ select }: { select: (city: string) => void }) {
  return (
    <MapView
      style={{ width: '100%', height: 300 }}
      initialRegion={{ latitude: 54.8, longitude: 24.6, latitudeDelta: 1.6, longitudeDelta: 2.4 }}
    >
      {points.map(({ city, latitude, longitude }) => (
        <Marker
          key={city}
          title={city + ' · Demo'}
          coordinate={{ latitude, longitude }}
          onPress={() => select(city)}
        />
      ))}
    </MapView>
  );
}
