import { Pressable, View, StyleSheet, Text } from 'react-native';

import { colors } from '../theme';

export interface ChipOption<T> {
  readonly value: T;
  readonly label: string;
}

/** A single-choice row of chips. */
export function Chips<T extends string | number | null>({
  options,
  value,
  onChange,
  testID,
}: {
  options: readonly ChipOption<T>[];
  value: T;
  onChange: (value: T) => void;
  testID?: string;
}) {
  return (
    <View style={styles.row}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={String(option.value)}
            testID={testID === undefined ? undefined : `${testID}-${String(option.value)}`}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={[styles.chip, selected && styles.chipSelected]}
          >
            <Text style={[styles.text, selected && styles.textSelected]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  chip: {
    minHeight: 44,
    paddingHorizontal: 8,
    alignItems: 'center',
    flexGrow: 1,
    justifyContent: 'center',
    borderRadius: 11,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.bgAlt,
  },
  chipSelected: { backgroundColor: '#39191e', borderColor: colors.brand },
  text: { color: colors.ink, fontSize: 14, fontWeight: '600' },
  textSelected: { color: '#ffffff' },
});
