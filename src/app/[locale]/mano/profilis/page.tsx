import Link from 'next/link';
import { AccountHeader } from '@/components/dashboard/account-header';
import { labels } from '@/components/dashboard/labels';
import { ShieldIcon } from '@/components/ui/icons';
import { Closure } from '@/components/dashboard/community';
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { ProfileForm } from '@/components/dashboard/profile-form';
import { getDictionary } from '@/i18n';
import { isLocale } from '@/i18n/config';
import { ensureProfile, fetchOwnProfile } from '@/lib/repositories/profiles';
import { routes } from '@/lib/routes';
import { getSessionUser } from '@/lib/supabase/server';

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const user = await getSessionUser();
  if (user === null) {
    redirect(
      `${routes.login(locale)}?next=${encodeURIComponent(routes.profile(locale))}`
    );
  }

  await ensureProfile(user.id);

  const dict = getDictionary(locale);
  const result = await fetchOwnProfile(user.id);

  // An editable fallback could overwrite the stored profile with empty values.
  if (!result.ok) throw new Error('Profile unavailable');

  const t = labels[locale];
  return (
    <div className="shell py-6 sm:py-10">
      <AccountHeader locale={locale} title={t.settings} settings />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="card min-w-0 p-4 sm:p-6">
          <h2 className="text-xl">{t.public}</h2>
          <p className="mb-6 mt-2 text-sm text-ink-muted">{t.phone}</p>
          <ProfileForm profile={result.data} dict={dict} />
        </section>
        <section className="card min-w-0 space-y-4 p-4 sm:p-6">
          <h2 className="flex items-center gap-2 text-xl"><ShieldIcon className="shrink-0 text-brand"/>{t.access}</h2>
          <div className="border-y border-line py-4">
            <p className="field-label">{t.email}</p>
            <p className="break-all">{user.email ?? '—'}</p>
          </div>
          <Link className="btn-ghost w-full" href={routes.passwordReset(locale)}>{t.password}</Link>
          <Closure locale={locale}/>
        </section>
      </div>
    </div>
  );
}
