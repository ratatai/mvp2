import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { useMarket } from '~/store';
import { Page, ui, Button, Field } from '~/ui';
export default function Chat() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { items, state, set, t } = useMarket();
  const [message, edit] = useState('');
  const listing = items.find((i) => i.listing.slug === slug);
  if (!listing) return <Page><Text style={ui.title}>{t('Объявление недоступно','Skelbimas nepasiekiamas','Listing unavailable')}</Text></Page>;
  return (
    <Page>
      <Text style={ui.title}>{listing.listing.title}</Text>
      <Text style={ui.text}>
        {t(
          'Демо · сообщения сохраняются только на телефоне',
          'Demonstracija · žinutės lieka telefone',
          'Demo · messages stay on this device',
        )}
      </Text>
      {(state.messages[slug] || []).map((line, i) => (
        <View key={i} style={[ui.box, { alignSelf: 'flex-end' }]}>
          <Text style={ui.strong}>{line}</Text>
        </View>
      ))}
      <Field
        label={t('Сообщение', 'Žinutė', 'Message')}
        value={message}
        onChangeText={edit}
        multiline
      />
      <Button
        label={t('Ещё в наличии?', 'Ar dar turite?', 'Still available?')}
        press={() =>
          edit(
            t('Здравствуйте! Ещё в наличии?', 'Sveiki! Ar dar turite?', 'Hello! Still available?'),
          )
        }
      />
      <Button
        primary
        label={t('Отправить · демо', 'Siųsti · demo', 'Send · demo')}
        press={() => {
          const line = message.trim();
          if (line) {
            set((old) => ({
              ...old,
              messages: { ...old.messages, [slug]: [...(old.messages[slug] || []), line] },
            }));
            edit('');
          }
        }}
      />
    </Page>
  );
}
