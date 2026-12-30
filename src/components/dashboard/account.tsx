import { redirect } from 'next/navigation';
import { ErrorState } from '@/components/ui/states';
import { getDictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';
import { fetchOwnerListings } from '@/lib/repositories/listings';
import { routes } from '@/lib/routes';
import { getSessionUser } from '@/lib/supabase/server';
import { AccountHeader } from './account-header';
import {createSupabaseServerClient} from '@/lib/supabase/server';
import {Navigation, Panel, Summary} from './community';
import {copy,type Overview} from './hub';
import { Inventory } from './inventory';

export async function Account({locale, home=false, status,panel}:{panel?:string;locale:Locale;home?:boolean;status?:string}) {
  const user = await getSessionUser();
  const url = home ? routes.dashboard(locale) : routes.myListings(locale);
  if (!user) redirect(routes.login(locale) + '?next=' + encodeURIComponent(url));
  const dict = getDictionary(locale);
  const t=copy[locale];
  const db=await createSupabaseServerClient();
  const {data,error}=await db.rpc('market_hub',{op:'overview',args:{}});
  const overview=data as unknown as Overview|null;
  const stats=overview?.stats??{};
  const other=panel==='wallet'||panel==='alerts'||panel==='inbox'||panel==='favorites';
  const result = other ? {ok:true,data:[]} as const : await fetchOwnerListings(user.id);
  const items=result.ok?result.data:[];
  return <div className="shell py-6 sm:py-10">
    <AccountHeader locale={locale} title={home ? dict.dashboard.title : dict.dashboard.listingsTitle}/>
    <Navigation locale={locale} tab={panel} count={overview?.unread}/>
    {error&&<p role="alert">{t.error}</p>}
    {other?<Panel key={panel} locale={locale} tab={panel}/>:panel==='trash'||panel==='stats'?
      <Summary locale={locale} panel={panel} items={items} stats={stats}/>:<>
    {home && <h2 className="mb-4 text-xl">{dict.dashboard.listingsTitle}</h2>}
    {!result.ok && <ErrorState title={dict.errors.genericTitle} text={dict.errors.genericText}
      action={{href:url, label:dict.common.back}}/>}
    <Inventory locale={locale} owner={user.id} listings={items.filter(i=>!stats[i.id]?.removed)} status={status} offline={!result.ok}/></>}
  </div>;
}
