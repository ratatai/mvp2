import { expect, it } from 'vitest';
import { isUnitPrice, restorePrices, unitSubmission } from '@/domain/unit-price';
import { photoDraft } from '@/domain/photo-draft';
import { buildDraftInput } from '@/components/listing-form/form-model';
import { draftToInsert, draftToUpdate } from '@/domain/listing.mapper';
import type { ListingDraft } from '@/domain/listing.contract';

it('does not silently reinterpret old totals or local drafts', () => {
  const values = restorePrices({ price: '160', quantity: '4', title: 'Michelin' });
  expect(values).toEqual({ price: '', previousPrice: '160', quantity: '4', title: 'Michelin' });
  expect(buildDraftInput('padangos', values).price).toBeNaN();
  expect(unitSubmission({price:160, quantity:4})).toBe(false);
  expect(isUnitPrice({quantity:4, price_basis:null})).toBe(false);
  expect(isUnitPrice({quantity:1})).toBe(true);
});

it('preserves confirmed prices when changing the stock count', () => {
  const v = restorePrices({price:'42.50',price_basis:'unit',quantity:'4'});
  const input = buildDraftInput('padangos', {...v,quantity:'2'});
  expect(input.price).toBe(42.5);
  expect(unitSubmission(input)).toBe(true);
  expect(isUnitPrice({quantity:2,price_basis:'unit'})).toBe(true);
});

it('marks new and edited records with the same unit', () => {
  const draft: ListingDraft<'padangos'> = {category:'padangos',title:'Test tyre',
    description:'Used tyre for sale',city:'Vilnius',condition:'used',quantity:4,price:42.5,
    specs:{brand:'Test',width:205,aspect_ratio:55,diameter:16,season:'summer'}};
  for (const payload of [draftToInsert(draft,{userId:'owner',slug:'test',status:'draft'}),draftToUpdate(draft)]) {
    expect(payload).toMatchObject({price:42.5,quantity:4,price_basis:'unit'});
  }
});

it('requires a seller decision on lot-only and inconsistent amounts',()=>{
  expect(photoDraft({quantity:4,total_eur:160},'160 за всё').values.price).toBeUndefined();
  expect(photoDraft({quantity:4,total_eur:160,unit_eur:50},'check').values.price).toBeUndefined();
  expect(photoDraft({quantity:4,total_eur:160,unit_eur:40},'4 по 40').values.price).toBe('40');
});
