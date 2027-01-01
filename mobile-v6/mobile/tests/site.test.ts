import {expect,it} from 'vitest';
import sample from '../catalog.example.json';
import {readSnapshot} from '~/siteCatalog';
const parse=(a:unknown)=>readSnapshot(JSON.stringify(a));
it('reads the three SQL seed categories without guessing unit prices',()=>{
 const d=parse(sample);
 expect(d.skipped).toBe(0);
 expect(d.rows.map(r=>r.unitKnown)).toEqual([false,false,false]);
 expect(d.rows.map(r=>r.size)).toEqual(expect.arrayContaining([expect.stringContaining('5x112'),expect.stringContaining('205/55 R16')]));
});
it.each([{status:'sold'},{status:'archived'},{moderation_status:'pending'},{price:0},{price:42.123},{quantity:0},{currency:'USD'},{specs:{}}])('drops invalid or nonpublic rows %j',delta=>{
 expect(parse([{...sample[0],...delta}])).toEqual({rows:[],skipped:1});
});
it('keeps only display fields and ignores duplicates',()=>{
 const row={...sample[0],quantity:1,phone:'private',user_id:'private'};
 const d=parse([row,row]);
 expect(d.rows[0]?.unitKnown).toBe(true);
 expect(d.skipped).toBe(1);
 expect(JSON.stringify(d)).not.toContain('private');
});
it('checks document size and shape',()=>{
 expect(()=>parse(Array(101).fill(null))).toThrow();
 expect(()=>parse({})).toThrow();
 expect(()=>parse(['ą'.repeat(250001)])).toThrow();
});
