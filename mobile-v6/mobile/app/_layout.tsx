import { MarketProvider } from '~/store';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { LocaleProvider } from '~/i18n/locale';
import { colors } from '~/theme';

export default function RootLayout() {
  return (
    <LocaleProvider>
      <MarketProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            title: 'RATATAI',
            headerStyle: { backgroundColor: colors.bg },
            headerTintColor: colors.ink,
            headerTitleStyle: { fontWeight: '700' },
            contentStyle: { backgroundColor: colors.bg },
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="results" options={{ title: '' }} />
          <Stack.Screen name="listing/[slug]" options={{ title: '' }} />
        </Stack>
      </MarketProvider>
    </LocaleProvider>
  );
}
