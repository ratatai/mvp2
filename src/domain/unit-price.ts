export function isUnitPrice(row: {quantity: number; price_basis?: string | null}) {
  return row.quantity === 1 || row.price_basis === 'unit';
}

// Preserve the previous amount for reference, but never submit it as a new price.
export function restorePrices(values: Record<string, string>) {
  if (!values.price || values.price_basis === 'unit' || values.quantity === '1') return values;
  return { ...values, previousPrice: values.price, price: '' };
}

export function unitSubmission(input: unknown) {
  return input !== null && typeof input === 'object' &&
    'price_basis' in input && input.price_basis === 'unit';
}
