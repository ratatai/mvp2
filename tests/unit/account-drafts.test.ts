import { afterEach, expect, it, vi } from 'vitest';
import { readDrafts, writeDraft, discardDraft, type LocalDraft } from '@/components/dashboard/local-drafts';

const draft: LocalDraft = {
  id:'00000000-0000-4000-8000-000000000001', step:1, category:'padangos',
  updated_at:'2026-12-23T12:00:00Z', values:{brand:'Kleber'}
};
afterEach(()=>vi.unstubAllGlobals());
function storage(){
  const data:Record<string,string> = {};
  vi.stubGlobal('localStorage',Object.assign(data,{
    getItem:(key:string)=>data[key], setItem:(key:string,value:string)=>{data[key]=value},
    removeItem:(key:string)=>{delete data[key]}
  }));
  return data;
}
it('scopes unfinished listings to a seller and updates them in place',()=>{
  storage();
  writeDraft('a',draft);
  writeDraft('b',draft);
  writeDraft('a',{...draft,step:2});
  expect(readDrafts('a')).toEqual([{...draft,step:2}]);
  discardDraft('a',draft.id);
  expect(readDrafts('a')).toEqual([]);
  expect(readDrafts('b')).toEqual([draft]);
});
it('ignores malformed items and skips foreign keys',()=>{
  const data=storage();
  data['ratatai:draft:v1:a:broken']='{';
  data['ratatai:draft:v1:a:other']=JSON.stringify(draft);
  writeDraft('a',draft);
  expect(readDrafts('a')).toEqual([draft]);
  expect(readDrafts('ab')).toEqual([]);
});
