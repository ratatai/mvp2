import { redirect } from 'next/navigation';
import { ErrorState } from '@/components/ui/states';
import { getDictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';
import { fetchOwnerListings } from '@/lib/repositories/listings';
import { routes } from '@/lib/routes';
import { getSessionUser } from '@/lib/supabase/server';
import { AccountHeader } from './account-header';
import { Inventory } from './inventory';

export async function Account({locale, home=false, status}:{locale:Locale;home?:boolean;status?:string}) {
  const user = await getSessionUser();
  const url = home ? routes.dashboard(locale) : routes.myListings(locale);
  if (!user) redirect(routes.login(locale) + '?next=' + encodeURIComponent(url));
  const dict = getDictionary(locale);
  const result = await fetchOwnerListings(user.id);
  return <div className="shell py-6 sm:py-10">
    <AccountHeader locale={locale} title={home ? dict.dashboard.title : dict.dashboard.listingsTitle}/>
    {home && <h2 className="mb-4 text-xl">{dict.dashboard.listingsTitle}</h2>}
    {!result.ok && <ErrorState title={dict.errors.genericTitle} text={dict.errors.genericText}
      action={{href:url, label:dict.common.back}}/>}
    <Inventory locale={locale} owner={user.id} listings={result.ok ? result.data : []} status={status} offline={!result.ok}/>
  </div>;
}
