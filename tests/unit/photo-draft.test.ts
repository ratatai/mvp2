import { expect, it, vi } from 'vitest';
import { photoDraft, pilotAllowed } from '@/domain/photo-draft';
import { buildDraftInput } from '@/components/listing-form/form-model';
import { parseListingDraft } from '@/domain/listing.validation';

const tire = { brand:'Kleber', width:195, aspect_ratio:60, diameter:16, dot:'2925', tread_depth:8.1 };
it('fills independent filters and computes total in cents', () => {
  const {values} = photoDraft({...tire, season:'winter', quantity:4, condition:'used', unit_eur:40}, 'Зимние б/у 4 по 40');
  expect(values).toMatchObject({width:'195', aspect_ratio:'60', diameter:'16', price:'160', manufacturing_year:'2025'});
  expect(parseListingDraft(buildDraftInput('padangos', {...values,city:'Vilnius', title:'Kleber', description:'Kleber 195/60 R16'})).ok).toBe(true);
});
it('does not use photographic guesses for terms or copy arbitrary keys', () => {
  expect(photoDraft({brand:'Kleber',condition:'new',quantity:4,total_eur:160,owner:'x',season:'winter'},'').values).toEqual({brand:'Kleber'});
});
it('does not assume four tires or convert missing price to zero', () => {
  const {values,unit} = photoDraft({...tire,unit_eur:40},'по 40 евро');
  expect(unit).toBe(40);
  expect(values.quantity).toBeUndefined();
  expect(buildDraftInput('padangos',values).price).toBeNaN();
});
it('leaves conflicting totals for review', () => {
  expect(photoDraft({unit_eur:40,total_eur:100,quantity:4},'4 x 40 = 100').values.price).toBeUndefined();
});
it.each([
  'Цена по 40 евро за штуку. Зимний комплект.',
  'Žieminių padangų komplektas po 40 €',
  'Winter set, €40 each, 195/60 R16, DOT 0425',
  '2 шт. по 40 €',
  '14 pcs at €40 each',
  '4.4 mm, €40 each',
  '2 шт. + 4 шт. по 40 €',
  '4x100, €40 each',
])('does not accept an unsupported count or calculated total: %s', note => {
  const { values, unit } = photoDraft({ ...tire, quantity: 4, unit_eur: 40 }, note);
  expect(values.quantity).toBeUndefined();
  expect(values.price).toBeUndefined();
  expect(unit).toBe(40);
  expect(values.width).toBe('195');
});
it('drops a model-supplied lot total tied to an unsupported count', () => {
  const draft = photoDraft({ quantity: 4, unit_eur: 40, total_eur: 160 }, '€40 each');
  expect(draft).toEqual({ values: {}, unit: 40 });
});
it.each(['4 шт. по 40 €', '4 vnt. po 40 €', '4 at €40 each', '4 x 40 EUR'])(
  'keeps an explicit count and per-tyre calculation: %s', note => {
    expect(photoDraft({ quantity: 4, unit_eur: 40 }, note).values)
      .toMatchObject({ quantity: '4', price: '160' });
  }
);
it('rejects invalid measurements and DOT', () => {
  expect(() => photoDraft({width:500},'')).toThrow();
  expect(() => photoDraft({dot:'5525'},'')).toThrow();
});
it('requires both an enabled account and server configuration', () => {
  try {
    vi.stubEnv('RATATAI_PILOT_ID','pilot');
    vi.stubEnv('OPENAI_API_KEY','');
    expect(pilotAllowed('pilot')).toBe(false);
    vi.stubEnv('OPENAI_API_KEY','mock');
    expect(pilotAllowed('other')).toBe(false);
    expect(pilotAllowed('pilot')).toBe(true);
  } finally { vi.unstubAllEnvs(); }
});
