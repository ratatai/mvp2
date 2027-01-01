import { expect, it } from 'vitest';
import { getDictionary } from '@/i18n';
import { sellerCopy, fillMissing } from '@/domain/seller-copy';
import { photoDraft } from '@/domain/photo-draft';

const tire = {brand:'Nokian',width:'355',aspect_ratio:'30',diameter:'20',season:'winter',
  condition:'used',dot:'1424',tread_depth:'7.5',city:'Vilnius',quantity:'4',price:'240'};
const rim = {brand:'BBS',diameter:'20',et:'0',pcd:'5x120',cb:'72.6',rim_width:'8.5'};
const ru = getDictionary('ru');
it.each(['lt','ru','en'] as const)('uses only supplied facts in %s',locale=>{
  const dict=getDictionary(locale);
  const draft=sellerCopy('padangos',tire,dict,locale);
  expect(draft.title).toBe('Nokian 355/30 R20');
  for(const item of [dict.season.winter,'Vilnius','DOT 1424',locale==='en'?'7.5 mm':locale==='lt'?'7,5 mm':'7,5 мм'])
    expect(draft.description).toContain(item);
  expect(draft.description).not.toContain('240');
  expect(draft.check).toEqual([]);
});
it('keeps zero offset and avoids claims about fitment or authenticity',()=>{
  const d=sellerCopy('ratlankiai',{...rim,fitment:'BMW',origin:'OEM'},ru,'ru');
  expect(d.description).toContain('ET 0');
  expect(d.description).toContain('CB 72,6 мм');
  expect(d.description).not.toMatch(/BMW|OEM|DOT/);
});
it('accepts nested complete wheels and flags inconsistent diameters',()=>{
 const v=Object.fromEntries([['rim',rim],['tire',tire]].flatMap(([prefix,values])=>
   Object.entries(values!).map(([k,val])=>[prefix+'.'+k,val])));
 const draft=sellerCopy('komplektiniai_ratai',v,ru,'ru');
 expect(draft.title).toContain('BBS R20 5x120');
 expect(draft.title).toContain('355/30 R20');
 expect(sellerCopy('komplektiniai_ratai',{...v,'rim.diameter':'18'},ru,'ru').check).toContain(ru.specs.diameter);
});
it('does not replace a seller description or emit disputed years',()=>{
 const d=sellerCopy('padangos',{...tire,manufacturing_year:'2021'},ru,'ru');
 expect(d.description).not.toMatch(/2021|1424/);
 expect(d.check).toContain('DOT');
 expect(fillMissing({description:'Мой текст',title:' ',price:'49'},d)).toEqual({description:'Мой текст',title:d.title,price:'49'});
});
it('removes contradictions flagged by the model before writing a draft',()=>{
 const d=photoDraft({brand:'Test',width:205,diameter:16,quantity:4,unit_eur:40,
   dot:'1424',tread_depth:7,conflicts:['terms','size','dot','tread']},'40');
 expect(d.values).toEqual({brand:'Test'});
 expect(d.unit).toBeUndefined();
 expect(d.conflicts).toContain('terms');
});
it('flags conflicting prices even without model warning',()=>{
 const d=photoDraft({brand:'Test',quantity:4,total_eur:90,unit_eur:40},'40');
 expect(d.conflicts).toEqual(['terms']);
 expect(d.values).toEqual({brand:'Test'});
});
it('writes a single rim without suggesting a set',()=>{
 const d=sellerCopy('ratlankiai',{...rim,quantity:'1'},ru,'ru');
 expect(d.description).toContain('Продаю диск · 1 шт.');
});
it.each(['lt','ru','en'] as const)('never cuts technical values in long %s titles', locale => {
  const dict = getDictionary(locale);
  const brand = 'A'.repeat(60);
  const model = 'B'.repeat(69);
  const tyre = sellerCopy('padangos', { ...tire, brand, model }, dict, locale);
  expect(tyre.title).toBe(brand + ' 355/30 R20');
  expect(tyre.description).toContain(model);
  const disk = sellerCopy('ratlankiai', { ...rim, brand, model: model + 'X' }, dict, locale);
  expect(disk.title).toBe(brand + ' R20 5x120');
  const wheels = sellerCopy('komplektiniai_ratai', {
    'tire.brand': brand, 'tire.model': model, 'tire.width': '375',
    'tire.aspect_ratio': '30', 'tire.diameter': '20',
    'rim.brand': brand, 'rim.diameter': '20', 'rim.pcd': '5x120',
  }, dict, locale);
  expect(wheels.title).toBe('375/30 R20 + R20 5x120');
});
