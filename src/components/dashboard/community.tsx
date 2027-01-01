'use client';
import { PaymentNotice } from '@/components/layout/payment-notice';
import { creditText } from '@/domain/credits';
import Link from 'next/link';
import {useEffect,useState} from 'react';
import {useRouter} from 'next/navigation';
import type {Locale} from '@/i18n/config';
import {routes} from '@/lib/routes';
import {copy,hub,type Entry,type Product,type Shop,type Message,type Overview} from './hub';

type Props={locale:Locale};
const tabs=['favorites','inbox','alerts','stats','wallet','trash'] as const;
export type Tab=typeof tabs[number];
export function Navigation({locale,tab,count}:{locale:Locale;tab?:string;count?:number}){
 return <nav className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
 {tabs.map(key=><Link key={key} className={'rounded-xl border p-3 text-center text-sm font-semibold hover:border-brand '+(tab===key?'border-brand bg-brand/10':'border-line bg-card')} aria-current={tab===key?'page':undefined} href={routes.dashboard(locale)+'?panel='+key}>
 {copy[locale][key]} {key==='alerts' && !!count && <span className="rounded-full bg-brand px-2 text-white">{count}</span>}</Link>)}</nav>
}

function useTask(){
 const [busy,set]=useState(false),[error,fail]=useState(false);
 async function run(fn:()=>Promise<void>){
  if(busy)return;
  set(true);fail(false);
  try{await fn()}catch{fail(true)}finally{set(false)}
 }
 return {busy,error,run};
}

function Composer({locale,send,busy}:{locale:Locale;send:(v:string)=>Promise<void>;busy:boolean}){
 const [body,edit]=useState('');
 const t=copy[locale];
 return <form className="space-y-2" onSubmit={async e=>{e.preventDefault();if(body.trim()&&!busy)await send(body.trim())}}>
 <PaymentNotice locale={locale} compact/>
 <textarea className="field" rows={3} aria-label={t.message} required placeholder={t.message} value={body} maxLength={1500} disabled={busy} onChange={e=>edit(e.target.value)}/>
 <button className="btn-primary" disabled={busy||!body.trim()}>{t.send}</button></form>
}

export function ProductLink({locale,row}:{locale:Locale;row:Product}){
 // Favorites and seller previews omit quantity and price_basis. Only the detail page can label the amount.
 return row.slug?<Link className="flex flex-wrap justify-between gap-2 break-words py-3 hover:underline" href={routes.listing(locale,row.slug)}>
 <span className="min-w-0">{row.title} {row.city}</span><strong>{getDictionary(locale).form.checkPrice}</strong></Link>:<p>{copy[locale].unavailable}</p>
}

export function ListingTools({ locale, item, slug, hasPublicPhone }: {
 locale: Locale;
 item: string;
 slug: string;
 hasPublicPhone: boolean;
}){
 const t=copy[locale],{busy,error,run}=useTask();
 const [view,set]=useState<{mine:boolean;saved:boolean}|null>(),[shop,show]=useState<Shop>(),[open,toggle]=useState(false),[sent,done]=useState(false);
 useEffect(()=>{
  let alive=true;
  import('@/lib/supabase/client').then(async ({createSupabaseBrowserClient})=>{
    const {data}=await createSupabaseBrowserClient().auth.getSession();
    const res=data.session?await hub<{mine:boolean;saved:boolean}>('view',{item}):null;
    if(alive)set(res);
  }).catch(()=>{if(alive)set(null)});
  return ()=>{alive=false};
 },[item]);
 return <section className="card mt-4 space-y-3 p-4 text-sm">
 {view===null && <Link className={hasPublicPhone ? 'btn-ghost w-full' : 'btn-primary w-full'} href={routes.login(locale)+'?next='+encodeURIComponent(routes.listing(locale,slug))}>{t.login}</Link>}
 {view && <button className="btn-ghost w-full" aria-pressed={view.saved} disabled={busy} onClick={()=>run(async()=>{await hub(view.saved?'forget':'save',{item});set({...view,saved:!view.saved})})}>{view.saved?'♥':'♡'} {view.saved?t.forget:t.save}</button>}
 {view && !view.mine && <>
 <button className="btn-primary w-full" aria-expanded={open} onClick={()=>toggle(!open)}>{t.write}</button>
 {open && <Composer locale={locale} busy={busy} send={body=>run(async()=>{await hub('send',{item,body});toggle(false);done(true)})}/>}
 {sent && <Link className="block underline" href={routes.dashboard(locale)+'?panel=inbox'}>{t.sent} · {t.inbox}</Link>}</>}
 <button className="btn-quiet w-full" disabled={busy} aria-expanded={!!shop} onClick={()=>run(async()=>show(shop?undefined:await hub<Shop>('seller',{item})))}>{t.seller} {shop?'−':'+'}</button>
 {shop && <div className="divide-y divide-line break-words"><h3 className="pb-2">{shop.name||t.user} · {shop.votes?'★ '+shop.stars+' / 5 · '+t.votes+' '+shop.votes:t.none}</h3>
 {shop.items.map(row=><ProductLink key={row.slug} locale={locale} row={row}/>)}</div>}
 {error&&<p role="alert">{t.error}</p>}</section>
}

export function Closure({locale}:Props){
 const t=copy[locale],{error,busy,run}=useTask();
 const [closing,set]=useState<boolean>();
 useEffect(()=>{hub<Overview>('overview').then(x=>set(x.closing)).catch(()=>set(undefined))},[]);
 return <div className="border-t border-line pt-4 text-sm">
 {closing&&<p role="status">{t.requested}</p>}
 <button className="btn-quiet text-brand" disabled={busy||closing===undefined} onClick={()=>run(async()=>{
 if(!closing&&!confirm(t.warning))return;
 await hub(closing?'cancel':'close');set(!closing)
 })}>{closing?t.cancel:t.close}</button>{error&&<p role="alert">{t.error}</p>}</div>
}

type Data={favorites:Product[];wallet:{balance:number;entries:Entry[]};inbox:Message[]};
export function Panel({locale,tab}:{locale:Locale;tab:'wallet'|'favorites'|'inbox'|'alerts'}){
 const t=copy[locale],router=useRouter(),{busy,error,run}=useTask();
 const [data,set]=useState<Partial<Data>>({}),[failed,fail]=useState(false),[thread,select]=useState(''),[version,bump]=useState(0);
 const credits=creditText[locale];
 const op=tab==='alerts'?'inbox':tab;
 useEffect(()=>{
  let alive=true,seq=0;
  async function load(){
   const n=++seq;
   try{const x=await hub<Data[typeof op]>(op);if(alive&&n===seq){set({[op]:x});fail(false)}}
   catch{if(alive&&n===seq)fail(true)}
  }
  load();
  const id=op==='inbox'?setInterval(()=>{if(!document.hidden)load()},20000):undefined;
  return ()=>{alive=false;clearInterval(id)}
 },[op,version]);
 function refresh(){bump(n=>n+1);router.refresh()}
 const key=(m:Message)=>m.item+'/'+m.peer;
 const messages=data.inbox??[], unread=(m:Message)=>!m.mine&&!m.seen;
 const list=messages.filter(m=>tab!=='alerts'||unread(m));
 const groups=[...new Map([...list].reverse().map(m=>[key(m),m])).values()].reverse();
 const chat=messages.filter(m=>key(m)===thread).reverse(),first=chat[0];
 const empty=<p className="py-6 text-ink-muted">{t.empty}{op==='favorites'?' · '+t.hint:''}</p>;
 const stamp=(s:string)=>new Date(s).toLocaleString(locale,{dateStyle:'short',timeStyle:'short'});
 return <section className="card space-y-4 p-4 sm:p-6">
 <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl">{t[tab]}</h2><button className="btn-quiet text-sm" disabled={busy} onClick={refresh}>↻ {t.refresh}</button></div>
 {(error||failed)&&<p role="alert">{t.error}</p>}
 {!data[op]&&!failed&&<p role="status">…</p>}
 {data.wallet&&<>
 <div className="rounded-xl border border-brand/30 bg-brand/10 p-5"><p>{credits.balance}</p><strong className="my-2 block text-3xl tabular-nums">{data.wallet.balance}</strong><p className="text-sm text-ink-muted">{credits.info}</p></div>
 <p className="text-sm">{credits.pilot} {data.wallet.entries.length>0 && credits.cost}</p>
 <h3>{t.history}</h3>{!data.wallet.entries.length&&empty}
 {data.wallet.entries.map(e=><div key={e.id} className="flex flex-wrap justify-between gap-2 border-t border-line pt-3"><span>{stamp(e.date)} · {e.reason==='welcome'?credits.welcome:credits.photo}</span><strong>{e.amount>0?'+':''}{e.amount}</strong></div>)}</>}
 {data.favorites&&(!data.favorites.length?empty:data.favorites.map(row=><div className="border-t border-line" key={row.item}><ProductLink row={row} locale={locale}/><button className="btn-quiet text-sm" disabled={busy} onClick={()=>run(async()=>{await hub('forget',{item:row.item});refresh()})}>{t.forget}</button></div>))}
 {data.inbox&&(!first?(!groups.length?empty:groups.map(m=>{
 const pending=messages.filter(x=>key(x)===key(m)&&unread(x));
 return <button key={key(m)} disabled={busy} className="block w-full min-w-0 space-y-1 rounded-xl border border-line p-4 text-left hover:border-brand" onClick={()=>run(async()=>{
 if(pending.length){await hub('read',{item:m.item,peer:m.peer,ids:pending.map(x=>x.id)});refresh()}
 select(key(m))
 })}><span className="block break-words font-semibold">{m.name||t.user} · {m.title||t.unavailable}</span><span className="block truncate">{m.body}</span><small>{stamp(m.date)} {pending.length>0&&<b className="text-brand">{t.new} · {pending.length}</b>}</small></button>
 })):<>
 <button className="btn-ghost" onClick={()=>{select('');refresh()}}>← {t.back}</button>
 <h3 className="break-words">{first.name||t.user} · {first.title||t.unavailable}</h3>
 {chat.map(m=><div key={m.id} className={'max-w-[90%] rounded-xl p-3 '+(m.mine?'ml-auto bg-brand/10':'bg-bg-alt')}><p className="whitespace-pre-wrap break-words">{m.body}</p><small className="text-ink-muted">{stamp(m.date)} {m.mine&&(m.seen?t.read:t.sent)}</small></div>)}
 <Composer key={thread+version} busy={busy} locale={locale} send={body=>run(async()=>{await hub('send',{item:first.item,peer:first.peer,body});refresh()})}/>
 {!first.seller&&chat.some(m=>!m.mine)&&<div><p>{first.rating?t.your:t.rate}</p>{[1,2,3,4,5].map(stars=><button key={stars} className="p-2 text-2xl text-amber-400" aria-label={stars+' / 5'} disabled={busy} onClick={()=>run(async()=>{await hub('rate',{item:first.item,stars});refresh()})}>{stars<=(first.rating??0)?'★':'☆'}</button>)}</div>}
 </>)}
 </section>
}

import type {Listing} from '@/domain/listing.contract';
import {getDictionary} from '@/i18n';
import type {Stats} from './hub';

export function Summary({locale,items,panel,stats}:Props & {items:readonly Listing[];panel:'trash'|'stats';stats:Record<string,Stats>}){
 const {busy,error,run}=useTask(),router=useRouter(),t=copy[locale],bin=panel==='trash';
 const rows=items.filter(i=>!!stats[i.id]?.removed===bin);
 return <section className="space-y-4"><h2 className="text-xl">{t[panel]}</h2>
 {!bin&&<p className="text-sm text-ink-muted">{t.metric}</p>}
 {error&&<p role="alert">{t.error}</p>}
 {!rows.length&&<p>{t.empty}</p>}
 {rows.map(i=>{const s=stats[i.id];return <div key={i.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
 <h3 className="min-w-0 break-words">{i.title}</h3>
 {bin?<button className="btn-ghost text-sm" disabled={busy} onClick={()=>run(async()=>{await hub('restore',{ids:[i.id]});router.refresh()})}>{t.restore}</button>:
 <div className="flex flex-wrap gap-4 text-sm">{t.views} · {s?.views??0} <span>♥ {t.favorites} · {s?.likes??0}</span></div>}</div>})}</section>
}

export function Bulk({locale,rows,picked,pick}:Props&{rows:Listing[];picked:string[];pick:(ids:string[])=>void}){
 const {busy,error,run}=useTask(),router=useRouter(),t=copy[locale],d=getDictionary(locale).dashboard;
 const selected=rows.filter(i=>picked.includes(i.id)),ids=selected.map(i=>i.id);
 if(!rows.length)return null;
 function action(op:string,label:string){
 return <button className="btn-ghost text-sm" disabled={busy} onClick={()=>run(async()=>{
 if(!confirm(label+' · '+ids.length+'?'))return;
 await hub(op,{ids});pick([]);router.refresh()
 })}>{label}</button>
 }
 return <div className="flex flex-wrap items-center gap-2 text-sm"><button className="btn-quiet" onClick={()=>pick(ids.length?[]:rows.slice(0,100).map(i=>i.id))}>{ids.length?t.clear+' · '+ids.length:t.all+(rows.length>100?' (100)':'')}</button>
 {!!ids.length&&<>{selected.every(i=>i.status==='active')&&action('sold',d.markSold)}{action('archive',d.archive)}{action('trash',t.move)}</>}
 {error&&<p role="alert">{t.error}</p>}</div>
}
