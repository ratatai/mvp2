import { useState } from 'react';
import { Text, View, Platform } from 'react-native';
import * as Picker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { Page, Field, Button, ui } from '~/ui';
import { importRows } from '~/market';
import { useMarket } from '~/store';
import type { Listing } from '@/domain/listing.contract';
import { useLocale } from '~/i18n/locale';

const sample =
  'brand;model;size;season;price;quantity;city;tread;year\nMichelin;Alpin;235/55 R18;winter;40;4;Vilnius;7;2023';
export default function Import() {
  const { t, publish, state } = useMarket();
  const { dict } = useLocale();
  const [csv, edit] = useState(''),
    [note, info] = useState(''),
    [rows, preview] = useState<Listing[]>([]);
  function change(text: string) {
    edit(text);
    preview([]);
    info('');
  }
  async function pick() {
    try {
      const result = await Picker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
      if (result.canceled) return;
      const file = result.assets[0]!;
      if ((file.size || 0) > 500000) throw Error('500 KB');
      change(Platform.OS === 'web' ? await file.file!.text() : await new File(file.uri).text());
    } catch (e) {
      info(String(e));
    }
  }
  function check() {
    try {
      const data = importRows(csv);
      const ids = new Set(state.mine.map((l) => l.id));
      const fresh = data.filter((l) => {
        if (ids.has(l.id)) return false;
        ids.add(l.id);
        return true;
      });
      preview(fresh);
      info(t('Новых', 'Nauji', 'New') + ' · ' + fresh.length + ' / ' + data.length);
    } catch (e) {
      preview([]);
      info(String(e));
    }
  }
  return (
    <Page>
      <Text style={ui.title}>CSV · 1–100</Text>
      <Text style={ui.text}>
        {t(
          'Локальный импорт. Цена всегда за штуку. Повторные строки пропускаются.',
          'Vietinis importas. Kaina už vienetą. Dublikatai praleidžiami.',
          'Local import. Prices per unit. Duplicate rows skipped.',
        )}
      </Text>
      <View style={ui.row}>
        <Button label={t('Выбрать файл', 'Pasirinkti failą', 'Choose file')} press={pick} />
        <Button label={t('Пример', 'Pavyzdys', 'Sample')} press={() => change(sample)} />
      </View>
      <Field
        label="CSV"
        multiline
        value={csv}
        onChangeText={change}
        maxLength={500000}
        placeholder={sample}
      />
      <Button label={t('Проверить', 'Tikrinti', 'Validate')} press={check} />
      <Text style={ui.strong}>{note}</Text>
      {rows.length > 0 && (
        <Button
          primary
          label={dict.common.save + ' · ' + rows.length}
          press={() => {
            publish(rows);
            change('');
            info('✓ ' + rows.length);
          }}
        />
      )}
      {rows.map((l) => (
        <Text key={l.slug} style={ui.text}>
          {l.title} · {l.quantity} {dict.common.pieces} · {l.price} € / 1
        </Text>
      ))}
    </Page>
  );
}
