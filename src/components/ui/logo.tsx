import Image from 'next/image';
import Link from 'next/link';

import type { Locale } from '@/i18n/config';
import { routes } from '@/lib/routes';
import { SITE } from '@/lib/site';

/** The original ratatai.com header artwork includes its own wordmark. */
export function Logo({ locale, footer = false }: { locale: Locale; footer?: boolean }) {
  return (
    <Link
      href={routes.home(locale)}
      aria-label={SITE.name}
      className="flex w-fit flex-none rounded-lg"
    >
      <Image
        src={SITE.logo.url}
        alt={SITE.name}
        width={footer ? 88 : 64}
        height={footer ? 88 : 64}
        priority={!footer}
        className={footer ? 'h-[88px] w-[88px] rounded-lg' : 'h-14 w-14 rounded-lg sm:h-16 sm:w-16'}
      />
    </Link>
  );
}
