import { headers } from 'next/headers';

import { SiteDocument } from '@/components/layout/site-document';
import { getDictionary } from '@/i18n';
import { DEFAULT_LOCALE, REQUEST_LOCALE_HEADER, isLocale } from '@/i18n/config';

import LocaleNotFound from './[locale]/not-found';
import './globals.css';

export async function generateMetadata() {
  const locale = await requestLanguage();
  return { title: getDictionary(locale).errors.notFoundTitle };
}

async function requestLanguage() {
  const requestLocale = (await headers()).get(REQUEST_LOCALE_HEADER);
  return isLocale(requestLocale) ? requestLocale : DEFAULT_LOCALE;
}

export default async function GlobalNotFound() {
  const locale = await requestLanguage();

  return (
    <SiteDocument locale={locale}>
      <LocaleNotFound locale={locale} />
    </SiteDocument>
  );
}
