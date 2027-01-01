import { useRef, type ComponentRef, type RefObject } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, radius } from '../theme';

import { applySizeInput, type SizeField, type SizeValue } from '../size-input';

type Field = SizeField;
type InputRef = ComponentRef<typeof TextInput>;

const NEXT: Readonly<Record<Field, Field | null>> = {
  width: 'aspectRatio',
  aspectRatio: 'diameter',
  diameter: null,
};

export function SizeFields({
  value,
  onChange,
  onPasted,
  labels,
}: {
  value: SizeValue;
  onChange: (value: SizeValue) => void;
  onPasted?: (value: SizeValue) => void;
  labels: Readonly<Record<Field, string>>;
}) {
  const refs: Record<Field, RefObject<InputRef | null>> = {
    width: useRef<InputRef>(null),
    aspectRatio: useRef<InputRef>(null),
    diameter: useRef<InputRef>(null),
  };

  const handle = (field: Field) => (text: string) => {
    const result = applySizeInput(value, field, text);
    onChange(result.value);

    if (result.pasted) {
      onPasted?.(result.value);
      refs[field].current?.blur();
      return;
    }

    if (!result.complete) return;

    // A full field hands over to the next one; the last one closes the
    // keyboard, because the iOS number pad has no "done" key.
    const next = NEXT[field];
    if (next !== null) refs[next].current?.focus();
    else refs[field].current?.blur();
  };

  const fields: readonly Field[] = ['width', 'aspectRatio', 'diameter'];

  return (
    <View style={styles.row}>
      {fields.map((field, index) => (
        <View key={field} style={styles.cell}>
          <Text style={styles.label}>{labels[field]}</Text>
          <View style={styles.inputRow}>
            {index > 0 && <Text style={styles.separator}>{field === 'diameter' ? 'R' : '/'}</Text>}
            <TextInput
              ref={refs[field]}
              testID={`size-${field}`}
              accessibilityLabel={labels[field]}
              value={value[field]}
              onChangeText={handle(field)}
              keyboardType="number-pad"
              inputMode="numeric"
              placeholder={field === 'width' ? '235' : field === 'aspectRatio' ? '55' : '18'}
              placeholderTextColor={colors.inkFaint}
              selectTextOnFocus
              style={styles.input}
            />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  cell: { flex: 1 },
  label: { color: colors.inkMuted, fontSize: 12, marginBottom: 6 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  separator: { color: colors.inkFaint, fontSize: 20, fontWeight: '600' },
  input: {
    flex: 1,
    minWidth: 0,
    height: 52,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.bgAlt,
    color: colors.ink,
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
});
