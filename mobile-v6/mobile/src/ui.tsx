import {
  StyleSheet,
  Pressable,
  Text,
  View,
  ScrollView,
  TextInput,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMarket } from './store';
import { useLocale } from './i18n/locale';
import { colors } from './theme';
import { categories, pictures } from './market';
import { Image } from 'react-native';
import { imageSource } from './demo/images';
import type { ListingCategory } from '@/domain/canonical';
import type { ReactNode } from 'react';
export const ui = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  page: { padding: 16, gap: 12, paddingBottom: 40 },
  box: { borderRadius: 16, backgroundColor: colors.card, padding: 14, gap: 10 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  title: { fontSize: 23, fontWeight: '800', color: colors.ink },
  strong: { fontSize: 16, fontWeight: '700', color: colors.ink },
  text: { fontSize: 14, color: colors.inkMuted, lineHeight: 20 },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    padding: 12,
    minHeight: 46,
    backgroundColor: colors.bgAlt,
    color: colors.ink,
    fontSize: 16,
  },
  btn: {
    backgroundColor: '#242730',
    borderRadius: 12,
    minHeight: 44,
    paddingHorizontal: 13,
    paddingVertical: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  label: { color: 'white', fontSize: 14, fontWeight: '600', textAlign: 'center' },
});
export function Button({
  label,
  press,
  primary = false,
}: {
  label: string;
  press: () => void;
  primary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={press}
      style={({ pressed }) => [
        ui.btn,
        primary && { backgroundColor: colors.brand },
        pressed && { opacity: 0.65 },
      ]}
    >
      <Text style={ui.label}>{label}</Text>
    </Pressable>
  );
}
export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 5 }}>
      <Text style={ui.text}>{label}</Text>
      <TextInput
        style={ui.input}
        accessibilityLabel={label}
        placeholderTextColor={colors.inkMuted}
        {...props}
      />
    </View>
  );
}
export function Page({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView edges={['bottom']} style={ui.root}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={ui.page}
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}
export function Categories({
  value,
  choose,
}: {
  value: ListingCategory;
  choose: (c: ListingCategory) => void;
}) {
  const { dict } = useLocale();
  const { t } = useMarket();
  return (
    <View style={ui.row}>
      {categories.map((c, i) => (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: c === value }}
          key={c}
          onPress={() => choose(c)}
          style={{
            flex: 1,
            alignItems: 'center',
            backgroundColor: colors.card,
            borderRadius: 14,
            overflow: 'hidden',
            borderWidth: 1.5,
            borderColor: c === value ? colors.brand : colors.line,
          }}
        >
          <Image
            style={{ height: 68, width: '100%' }}
            resizeMode="contain"
            source={imageSource(pictures[i]!)}
          />
          <Text style={[ui.label, { fontSize: 13, paddingVertical: 6 }]}>
            {i === 2 ? t('В сборе', 'Ratai', 'Wheels') : dict.category[c]}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
export function Actions({ slug }: { slug: string }) {
  const { state, t, toggle } = useMarket();
  const router = useRouter();
  const fav = state.favorites.includes(slug),
    compare = state.compare.includes(slug);
  return (
    <View style={[ui.row, { gap: 0 }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('Сравнить', 'Palyginti', 'Compare')}
        accessibilityState={{ selected: compare }}
        style={{ padding: 10 }}
        onPress={() => {
          if (!compare && state.compare.length >= 3) router.push('/compare');
          else toggle('compare', slug);
        }}
      >
        <Ionicons
          name="git-compare-outline"
          size={22}
          color={compare ? '#ff515d' : colors.inkMuted}
        />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('Избранное', 'Įsiminti', 'Save')}
        accessibilityState={{ selected: fav }}
        style={{ padding: 10 }}
        onPress={() => toggle('favorites', slug)}
      >
        <Ionicons
          name={fav ? 'heart' : 'heart-outline'}
          size={23}
          color={fav ? '#ff515d' : colors.ink}
        />
      </Pressable>
    </View>
  );
}
export function CompareButton() {
  const { state, t } = useMarket();
  const router = useRouter();
  return state.compare.length ? (
    <Button
      label={t('Сравнить', 'Palyginti', 'Compare') + ' · ' + state.compare.length + '/3'}
      press={() => router.push('/compare')}
    />
  ) : null;
}
