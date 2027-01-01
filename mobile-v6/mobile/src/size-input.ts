/** Size field logic without React Native imports, so it runs under Node tests. */
import { parsePastedTireSize } from '@/lib/search';

export interface SizeValue {
  readonly width: string;
  readonly aspectRatio: string;
  readonly diameter: string;
}

export const EMPTY_SIZE: SizeValue = { width: '', aspectRatio: '', diameter: '' };

export type SizeField = keyof SizeValue;
type Field = SizeField;

const LENGTH: Readonly<Record<Field, number>> = { width: 3, aspectRatio: 2, diameter: 2 };
/**
 * What a change in one field does to the three fields. Exported for tests.
 *
 * - digits that fit the field: that field changes;
 * - anything longer or with separators: tried as a whole pasted size and, when
 *   it is one, spread over all three fields;
 * - otherwise the extra characters are dropped.
 */
export function applySizeInput(
  current: SizeValue,
  field: Field,
  text: string
): { readonly value: SizeValue; readonly pasted: boolean; readonly complete: boolean } {
  const max = LENGTH[field];
  const digitsOnly = /^\d*$/.test(text);

  if (digitsOnly && text.length <= max) {
    return { value: { ...current, [field]: text }, pasted: false, complete: text.length === max };
  }

  const parsed = parsePastedTireSize(text);
  if (parsed !== null) {
    return {
      value: {
        width: String(parsed.width),
        aspectRatio: String(parsed.aspect_ratio),
        diameter: String(parsed.diameter),
      },
      pasted: true,
      complete: true,
    };
  }

  const digits = text.replace(/\D/g, '').slice(0, max);
  return { value: { ...current, [field]: digits }, pasted: false, complete: digits.length === max };
}
