import {z} from 'zod';
import {rowToListing} from '@/domain/listing.mapper';
import type {ListingRow} from '@/lib/supabase/database.types';

const entry = z.object({
  id:z.string().uuid(),slug:z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  title:z.string().trim().min(3).max(140),city:z.string().trim().min(1).max(100),
  price:z.number().positive().max(1000000).refine(p=>Math.abs(p*100-Math.round(p*100))<1e-6),
  quantity:z.number().int().min(1).max(100),currency:z.literal('EUR'),country:z.literal('LT'),
  category:z.string(),condition:z.string(),specs:z.record(z.string(),z.unknown()),
  status:z.literal('active'),moderation_status:z.literal('approved'),
  created_at:z.string(),updated_at:z.string(),published_at:z.string().nullable()
});

export function readSnapshot(text:string) {
  if(text.length>500000 || encodeURIComponent(text).replace(/%[0-9A-F]{2}/g,'x').length>500000) throw Error('500 KB');
  const raw:unknown=JSON.parse(text.replace(/^\uFEFF/,''));
  if(!Array.isArray(raw)||raw.length>100) throw Error('100');
  const seen=new Set<string>();
  const rows=raw.flatMap(value=>{
    const checked=entry.safeParse(value);
    if(!checked.success)return [];
    const row=checked.data;
    if(seen.has(row.id)||seen.has(row.slug))return [];
    const result=rowToListing({...row,description:'',area:null} as ListingRow);
    if(!result.ok)return [];
    seen.add(row.id);seen.add(row.slug);
    const {id,title,city,price,quantity}=row;
    const l=result.listing;
    const tire=l.category==='padangos'?l.specs:l.category==='komplektiniai_ratai'?l.specs.tire:null;
    const rim=l.category==='ratlankiai'?l.specs:l.category==='komplektiniai_ratai'?l.specs.rim:null;
    const size=tire?tire.width+'/'+tire.aspect_ratio+' R'+tire.diameter:'R'+rim?.diameter;
    return [{id,title,city,price,quantity,unitKnown:quantity===1,
      size:[size,rim?.pcd].filter(Boolean).join(' · '),depth:tire?.tread_depth}];
  });
  return {rows,skipped:raw.length-rows.length};
}
