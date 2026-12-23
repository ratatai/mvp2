import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Account } from '@/components/dashboard/account';
import { isLocale } from '@/i18n/config';

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AccountPage({params,searchParams}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{status?:string|string[]}>;
}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  const {status} = await searchParams;
  return <Account locale={locale} status={typeof status === 'string' ? status : undefined} home/>;
}
