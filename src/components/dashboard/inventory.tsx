'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { ImageIcon, SearchIcon } from '@/components/ui/icons';
import { isListingStatus } from '@/domain/canonical';
import type { Listing } from '@/domain/listing.contract';
import { primaryImageOf } from '@/domain/listing.mapper';
import { getDictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';
import { isUnitPrice } from '@/domain/unit-price';
import { formatDate, formatPrice } from '@/lib/format';
import { routes } from '@/lib/routes';
import { Bulk } from './community';
import {copy} from './hub';
import { ListingActions } from './listing-actions';
import { labels } from './labels';
import { discardDraft, readDrafts, type LocalDraft } from './local-drafts';

const sections = ['all','active','draft','sold','archived'] as const;
const order = ['latest','oldest','low','high'] as const;
const tones = {
  draft:'text-sky-300 border-sky-400/30', active:'text-emerald-300 border-emerald-400/30',
  sold:'text-amber-300 border-amber-400/30', archived:'text-ink-muted'
};
function indexSpecs(specs:Listing['specs'] | Record<string,string>) {
  const raw = specs as Record<string,unknown>;
  const tire = (typeof raw.tire === 'object' && raw.tire ? raw.tire : raw) as Record<string,unknown>;
  const rim = (typeof raw.rim === 'object' && raw.rim ? raw.rim : raw) as Record<string,unknown>;
  const width = tire.width ?? raw['tire.width'];
  const aspect = tire.aspect_ratio ?? raw['tire.aspect_ratio'];
  const diameter = tire.diameter ?? raw['tire.diameter'] ?? raw['rim.diameter'];
  return [tire.brand, tire.model, tire.dot, raw['tire.brand'],raw['tire.model'],rim.brand,rim.model,
    raw['rim.brand'],rim.pcd,raw['rim.pcd'], diameter && 'R'+diameter,
    [width,aspect,diameter].join('')].filter(Boolean).join(' ');
}

function searchable(value:string) {
  return value.toLowerCase().replace(/(\d)\s*[rр](?=\s*\d)/g,'$1').replace(/[\s/.-]+/g,'');
}

export function Inventory({listings, locale, owner, status, offline}:{
  listings:readonly Listing[]; locale:Locale; owner:string; status?:string; offline:boolean;
}) {
  const dict = getDictionary(locale);
  const t = labels[locale];
  const d = dict.dashboard;
  const path = usePathname();
  const current = useSearchParams().get('status') ?? status;
  const section = isListingStatus(current) ? current : 'all';
  const [query, search] = useState('');
  const [picked,pick]=useState<string[]>([]);
  const [sort, sortBy] = useState('latest');
  const [local, setLocal] = useState<LocalDraft[]>([]);
  const [failed, fail] = useState(false);
  useEffect(() => {
    function refresh() {
      try { setLocal(readDrafts(owner)); }
      catch { setLocal([]); fail(true); }
    }
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener('pageshow', refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('pageshow', refresh);
    };
  },[owner]);
  function remove(id:string) {
    if (!window.confirm(t.remove)) return;
    try {
      discardDraft(owner,id);
      setLocal(items => items.filter(item => item.id !== id));
    } catch { fail(true); }
  }
  const badges = {active:d.statusActive, draft:d.statusDraft, sold:d.statusSold, archived:d.statusArchived};
  const items = [...listings.map(item => ({
    listing:item as Listing|null, id:item.id, title:item.title, status:item.status, category:item.category,
    known:isUnitPrice(item), price:item.price as number|null, city:item.city, updated:item.updated_at,
    specs:indexSpecs(item.specs), href:routes.editListing(locale,item.id)
  })), ...local.map(item => ({
    listing:null, id:item.id, title:item.values.title || item.values.brand || dict.category[item.category],
    category:item.category, status:'draft' as const, city:item.values.city, updated:item.updated_at,
    known:item.values.price_basis==='unit' || item.values.quantity==='1',
    price:item.values.price ? Number(item.values.price) : null,
    specs:indexSpecs(item.values), href:routes.createListing(locale)+'?draft='+item.id
  }))];
  const matches = items.filter(item => {
    if (section !== 'all' && item.status !== section) return false;
    const haystack = searchable([item.title,item.city,dict.category[item.category],item.specs].join(' '));
    return query.trim().split(/\s+/).every(word => haystack.includes(searchable(word)));
  }).sort((a,b) => {
    if (sort === 'low' || sort === 'high') {
      if (a.known !== b.known) return a.known ? -1 : 1;
      if (!a.known) return 0;
      if (a.price === null || b.price === null) return Number(a.price === null)-Number(b.price === null);
      return (a.price-b.price)*(sort === 'low' ? 1 : -1);
    }
    return (Date.parse(a.updated)-Date.parse(b.updated))*(sort === 'oldest' ? 1 : -1);
  });
  return <section aria-label={t.filters} className="space-y-5">
    <nav aria-label={t.filters} className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
      {sections.map(key => <Link key={key} scroll={false} aria-current={section===key ? 'page' : undefined}
        href={key==='all' ? path : path+'?status='+key} onClick={()=>search('')}
        className={'flex min-h-touch items-center justify-between gap-1 rounded-xl border px-3 py-3 text-sm font-semibold transition lg:p-4 '+
          (key==='all' ? 'col-span-2 sm:col-span-1 ' : '')+
          (key===section ? 'border-brand bg-brand/10 text-white' : 'bg-card text-ink-muted hover:border-line-strong hover:text-ink')}>
        {t[key]} <span className={'rounded-lg px-2 py-0.5 text-xs tabular-nums '+(key===section?'bg-brand text-white':'bg-white/10')}>
          {offline ? '—' : items.filter(i=>key==='all'||i.status===key).length}
        </span>
      </Link>)}
    </nav>
    {failed && <p role="alert">{t.localError}</p>}
    <div className="flex flex-col gap-3 sm:flex-row">
      <label className="relative flex-1">
        <SearchIcon className="absolute left-3 top-3 text-ink-muted"/>
        <input type="search" className="field pl-10 max-sm:text-sm" value={query} onChange={e=>search(e.target.value)}
          aria-label={t.search} placeholder={t.search}/>
      </label>
      <select className="field sm:w-64" aria-label={t.order} value={sort} onChange={e=>sortBy(e.target.value)}>
        {order.map(key=><option key={key} value={key}>{t[key]}</option>)}
      </select>
    </div>
    {query && <p role="status" className="text-sm text-ink-muted">{t.count} · {matches.length}</p>}
    {!matches.length && !offline && <div className="card px-5 py-12 text-center">
      <ImageIcon className="mx-auto mb-4 text-ink-muted" width={32} height={32}/>
      <h3 className="text-lg">{query ? t.noMatch : section==='all' ? d.emptyTitle : t.empty}</h3>
      {query ? <button className="btn-quiet" onClick={()=>search('')}>{t.clear}</button> :
        <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">{section==='all' ? d.emptyText : t[`${section}Hint`]}</p>}
    </div>}
    <Bulk locale={locale} rows={matches.flatMap(m=>m.listing?[m.listing]:[])} picked={picked} pick={pick}/>
    <ul className="space-y-4">
      {matches.map(item=>{
        const row = item.listing;
        const photo = row && primaryImageOf(row.images);
        const live = row?.status==='active' && row.moderation_status==='approved';
        const url = live ? routes.listing(locale,row.slug) : item.href;
        return <li key={item.id} className="card grid min-w-0 grid-cols-[76px_minmax(0,1fr)] gap-3 p-3 sm:grid-cols-[164px_minmax(0,1fr)] sm:gap-x-5 sm:p-5">
          <Link href={url} aria-label={item.title} className="relative flex h-20 items-center justify-center overflow-hidden rounded-xl bg-bg-alt sm:row-span-2 sm:h-full sm:min-h-32">
            {photo ? <Image fill sizes="164px" className="object-cover" src={photo.public_url} alt=""/> : <ImageIcon className="text-ink-muted"/>}
          </Link>
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
              {row && <label className="flex items-center gap-2"><input className="h-5 w-5 accent-orange-500" type="checkbox" checked={picked.includes(row.id)} onChange={e=>pick(e.target.checked?[...picked,row.id]:picked.filter(x=>x!==row.id))}/>{copy[locale].select}</label>}
              <span className={'chip '+tones[item.status]}>{badges[item.status]}</span>
              {!row && <span>{t.device}</span>}
              {row && row.status==='active' && !live && <span className="text-warning">{row.moderation_status==='pending'?d.moderationPending:d.moderationRejected}</span>}
              <time dateTime={item.updated}>{t.updated} · {formatDate(item.updated,locale)}</time>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <h3 className="min-w-0 flex-1 basis-60 break-words text-base sm:text-lg"><Link href={url} className="hover:underline">{item.title}</Link></h3>
              {item.price!==null && <strong className="text-xl">{formatPrice(item.price,locale)} <small>{item.known ? dict.listing.priceForOne : dict.form.checkPrice}</small></strong>}
            </div>
            <p className="mt-1 break-words text-sm text-ink-muted">{[dict.category[item.category],row && row.quantity+' '+dict.common.pieces,item.city].filter(Boolean).join(' · ')}</p>
          </div>
          <div className="col-span-2 flex flex-wrap items-center gap-2 border-t border-line pt-3 sm:col-span-1">
            <Link href={item.href} className="btn-ghost px-3 py-2 text-sm">{item.status==='draft'?t.resume:dict.common.edit}</Link>
            {row ? <ListingActions listingId={row.id} status={row.status} dict={dict} locale={locale}/> :
              <button type="button" className="btn-quiet text-sm" onClick={()=>remove(item.id)}>{dict.common.delete}</button>}
          </div>
        </li>;
      })}
    </ul>
  </section>;
}
