import { useEffect, useRef, useState } from 'react';
import { View, Text, Platform } from 'react-native';
import { WebView } from 'react-native-webview';
import * as Picker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { parsePastedTireSize } from '@/lib/search';
import { formatTireSize } from '@/domain/listing.validation';
import { Button, ui } from './ui';
import { useMarket } from './store';

export function Scan({ done }: { done: (value: string) => void }) {
  const { t } = useMarket();
  const [open, show] = useState(false),
    [html, load] = useState(''),
    [note, setNote] = useState(''),
    [candidate, setCandidate] = useState('');
  const frame = useRef<HTMLIFrameElement>(null);
  const error = t(
    'Не удалось прочитать. Введи размер вручную.',
    'Įveskite dydį rankiniu būdu.',
    'Could not read the size. Enter it manually.',
  );
  function finish(text: string) {
    const size = parsePastedTireSize(text.trim());
    load('');
    setCandidate(size ? formatTireSize(size) : '');
    setNote(size ? '' : error);
  }
  useEffect(() => {
    if (!html) return;
    const timer = setTimeout(() => finish(''), 30000);
    function receive(e: MessageEvent) {
      if (
        frame.current &&
        e.source === frame.current.contentWindow &&
        typeof e.data?.ratatai === 'string'
      )
        finish(e.data.ratatai);
    }
    if (Platform.OS === 'web') window.addEventListener('message', receive);
    return () => {
      clearTimeout(timer);
      if (Platform.OS === 'web') window.removeEventListener('message', receive);
    };
  }, [html]);
  async function pick(camera: boolean) {
    try {
      if (camera && !(await Picker.requestCameraPermissionsAsync()).granted) {
        setNote(error);
        return;
      }
      const options = { allowsEditing: true, aspect: [4, 1] as [number, number], quality: 1 };
      const result = await (camera
        ? Picker.launchCameraAsync(options)
        : Picker.launchImageLibraryAsync(options));
      if (result.canceled) return;
      setNote('OCR…');
      setCandidate('');
      const photo = await manipulateAsync(result.assets[0]!.uri, [{ resize: { width: 1200 } }], {
        format: SaveFormat.JPEG,
        base64: true,
      });
      const asset = Asset.fromModule(require('../assets/reader.html'));
      const source =
        Platform.OS === 'web'
          ? await (await fetch(asset.uri)).text()
          : await new File((await asset.downloadAsync()).localUri!).text();
      if (!photo.base64 || !source.includes('PHOTO_BYTES')) throw Error();
      load(source.replace('PHOTO_BYTES', photo.base64));
    } catch {
      setNote(error);
    }
  }
  return (
    <View style={{ gap: 6 }}>
      <Button
        label={t('Сканер', 'Skaitytuvas', 'Scan size')}
        press={() => {
          show(!open);
          load('');
          setNote('');
          setCandidate('');
        }}
      />
      {open && (
        <>
          <Text style={ui.text}>
            {t(
              'Выдели строку размера крупно и ровно',
              'Pažymėkite tik dydžio eilutę',
              'Crop tightly to a horizontal size marking',
            )}
          </Text>
          <View style={ui.row}>
            <Button label={t('Камера', 'Kamera', 'Camera')} press={() => pick(true)} />
            <Button label={t('Фото', 'Nuotrauka', 'Photo')} press={() => pick(false)} />
          </View>
          {!!note && <Text style={ui.text}>{note}</Text>}
          {!!candidate && (
            <Button
              primary
              label={'✓ ' + candidate}
              press={() => {
                done(candidate);
                show(false);
                setCandidate('');
              }}
            />
          )}
          {!!html && (
            <View style={{ width: 2, height: 2 }}>
              {Platform.OS === 'web' ? (
                <iframe ref={frame} sandbox="allow-scripts" srcDoc={html} width="1" height="1" />
              ) : (
                <WebView
                  originWhitelist={['*']}
                  source={{ html }}
                  onMessage={(e) => finish(e.nativeEvent.data)}
                  onError={() => finish('')}
                />
              )}
            </View>
          )}
        </>
      )}
    </View>
  );
}
