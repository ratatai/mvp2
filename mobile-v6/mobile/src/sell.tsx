import { useState } from 'react';
import { Text, View, Image, Pressable, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import * as Picker from 'expo-image-picker';
import { File, Paths } from 'expo-file-system';
import { Page, Field, Button, Categories, ui } from './ui';
import { useLocale } from './i18n/locale';
import { useMarket } from './store';
import { blank, makeListing, type Fields } from './market';
import { Chips } from './components/Chips';
import { Scan } from './scan';
import type { ListingCategory } from '@/domain/canonical';
import { RIM_MATERIALS, TIRE_SEASONS } from '@/domain/canonical';
import { interpolate } from '@/i18n';
export function Sell() {
  const { t, publish } = useMarket(),
    { dict, m } = useLocale();
  const [f, update] = useState<Fields>(blank),
    [photos, setPhotos] = useState<string[]>([]),
    [error, fail] = useState('');
  const router = useRouter();
  const put = (key: string, value: string) => update((prev) => ({ ...prev, [key]: value }));
  function field(key: string, label: string, hint = '') {
    return (
      <Field
        key={key}
        label={label}
        value={f[key] ?? ''}
        onChangeText={(value) => put(key, value)}
        placeholder={hint}
      />
    );
  }
  async function pick(camera: boolean) {
    try {
      if (camera && !(await Picker.requestCameraPermissionsAsync()).granted) throw Error('Camera');
      const result = await (camera
        ? Picker.launchCameraAsync({ quality: 0.65 })
        : Picker.launchImageLibraryAsync({
            allowsMultipleSelection: true,
            selectionLimit: 10 - photos.length,
            quality: 0.65,
          }));
      if (!result.canceled)
        setPhotos((old) => [...old, ...result.assets.map((a) => a.uri)].slice(0, 10));
    } catch (e) {
      fail(String(e));
    }
  }
  function save() {
    try {
      const id = 'local-' + Date.now();
      const row = makeListing(f, photos, id);
      if (Platform.OS !== 'web')
        row.images.forEach((image, index) => {
          const file = new File(photos[index]!);
          const target = new File(Paths.document, id + '-' + index + file.extension);
          file.copy(target);
          Object.assign(image, { public_url: target.uri, storage_path: target.uri });
        });
      publish([row]);
      update(blank);
      setPhotos([]);
      fail('');
      router.push({ pathname: '/listing/[slug]', params: { slug: id } });
    } catch (e) {
      fail(t('Проверь поля', 'Patikrinkite laukus', 'Check fields') + ' · ' + String(e));
    }
  }
  return (
    <Page>
      <Text style={ui.title}>{dict.nav.createListing}</Text>
      <Text style={ui.text}>
        {t(
          'Демо · сохранение только на этом устройстве',
          'Demo · tik šiame įrenginyje',
          'Demo · saved on this device only',
        )}
      </Text>
      <Categories value={f.category as ListingCategory} choose={(c) => put('category', c)} />
      <View style={ui.row}>
        {photos.length < 10 && (
          <>
            <Button label={t('Камера', 'Kamera', 'Camera')} press={() => pick(true)} />
            <Button
              label={t('Галерея', 'Galerija', 'Gallery') + ' ' + photos.length + '/10'}
              press={() => pick(false)}
            />
          </>
        )}
        {photos.map((uri, i) => (
          <Pressable key={i} onPress={() => setPhotos(photos.filter((_, n) => n !== i))}>
            <Image source={{ uri }} style={{ width: 70, height: 70, borderRadius: 8 }} />
            <Text
              style={{ position: 'absolute', right: 1, color: 'white', backgroundColor: 'black' }}
            >
              {' '}
              ×{' '}
            </Text>
          </Pressable>
        ))}
      </View>
      <Chips
        value={f.condition!}
        onChange={(v) => put('condition', v)}
        options={(['used', 'new'] as const).map((v) => ({ label: dict.condition[v], value: v }))}
      />
      {f.category !== 'ratlankiai' && (
        <View style={ui.box}>
          {field('brand', dict.filters.brand, 'Michelin')}
          {field('model', dict.specs.model)}
          {field('size', dict.specs.size, '235/55 R18')}
          <Scan done={(value) => put('size', value)} />
          <Chips
            value={f.season!}
            onChange={(v) => put('season', v)}
            options={TIRE_SEASONS.map((v) => ({ value: v, label: dict.season[v] }))}
          />
          {field('tread', dict.specs.tread_depth, '6,5')}
          {field('year', dict.specs.manufacturing_year, '2023')}
          <Chips
            value={f.sale!}
            onChange={(v) => put('sale', v)}
            options={(['single', 'pair', 'set'] as const).map((v) => ({
              label: dict.saleUnit[v],
              value: v,
            }))}
          />
        </View>
      )}
      {f.category !== 'padangos' && (
        <View style={ui.box}>
          {field('rimBrand', dict.nav.rims + ' · ' + dict.specs.brand, 'BMW')}
          {field('diameter', dict.filters.diameter, '18')}
          {field('j', dict.filters.rimWidth, '8')}
          {field('pcd', 'PCD', '5x120')}
          {field('cb', 'CB', '72.6')}
          {field('et', 'ET', '20')}
          {field('car', dict.specs.fitment, 'BMW 5 E60')}
          <Chips
            value={f.material!}
            onChange={(v) => put('material', v)}
            options={RIM_MATERIALS.map((v) => ({ label: dict.material[v], value: v }))}
          />
        </View>
      )}
      {field('quantity', m.quantityTitle)}
      {field('price', interpolate(m.perItem, { price: '€' }), '40')}
      {field('city', dict.filters.city)}
      {field('description', dict.listing.description)}
      {!!error && <Text style={{ color: '#ff8088' }}>{error}</Text>}
      <Button primary label={dict.common.save + ' · ' + m.demoBanner} press={save} />
      <Button label="CSV" press={() => router.push('/import')} />
    </Page>
  );
}
