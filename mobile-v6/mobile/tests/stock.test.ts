import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { importRows, examples } from '~/market';
import { stockValues, editStock } from '~/stock';

const csv = readFileSync('inventory.csv', 'utf8');
const inventory = importRows(csv);
it('edits all three categories without creating new listings or changing their source', () => {
  for (const row of inventory) {
    const changed = editStock(row, '49,95', '2');
    expect(changed).toMatchObject({ price:49.95, quantity:2, slug:row.slug, images:row.images, specs:row.specs });
    expect(changed.description).toContain('2 ×');
    expect(row.quantity).toBe(4);
    expect(editStock({...row,description:'User description'}, '44', '2').description).toBe('User description');
  }
});
it('keeps demo listings immutable',()=>expect(()=>editStock(examples[0]!, '50','2')).toThrow());
it.each(['0','-1','1.001','1e3','1 234','1000001','Infinity',''])('rejects invalid price %s', price=>{
  expect(()=>stockValues(price,'2')).toThrow();
});
it.each(['0','1.2','1e1','101','-2',''])('rejects invalid quantity %s', qty=>{
  expect(()=>stockValues('33',qty)).toThrow();
});
it('respects pairs and sets',()=>{
  expect(()=>stockValues('25','3','pair')).toThrow();
  expect(()=>stockValues('25','1','set')).toThrow();
  expect(stockValues('25','4','pair')).toEqual({price:25,quantity:4});
});
it('never invents four items for an empty stock cell',()=>{
  expect(()=>importRows(csv.replace(';40;4;', ';40;;'))).toThrow();
});
it('limits pasted UTF-8 input',()=>expect(()=>importRows('ą'.repeat(250001))).toThrow('500 KB'));
