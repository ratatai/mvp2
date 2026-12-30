import Link from 'next/link';
import { signOutAction } from '@/app/actions/auth';
import { UserIcon, PlusIcon } from '@/components/ui/icons';
import { getDictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';
import { routes } from '@/lib/routes';
import { labels } from './labels';

export function AccountHeader({ locale, title, settings=false }: {locale:Locale; title:string; settings?:boolean}) {
  const dict = getDictionary(locale);
  const t = labels[locale];
  return <header className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-6">
    <div>
      <h1 className="text-2xl sm:text-3xl">{title}</h1>
      <p className="mt-2 text-sm text-ink-muted">{t.hint}</p>
    </div>
    <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
      <Link href={settings ? routes.myListings(locale) : routes.profile(locale)}
        className="btn-ghost grow px-3 text-sm sm:grow-0">
        <UserIcon width={17} height={17}/>{settings ? dict.nav.myListings : t.settings}
      </Link>
      <form action={signOutAction}>
        <input type="hidden" name="locale" value={locale}/>
        <button type="submit" className="btn-quiet text-sm">{dict.nav.logout}</button>
      </form>
      {!settings && <Link href={routes.createListing(locale)} className="btn-primary w-full text-sm sm:w-auto">
        <PlusIcon width={18} height={18}/>{dict.dashboard.newListing}
      </Link>}
    </div>
  </header>;
}
