import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import { getDictionary, type Dictionary } from '@/i18n';
import { DEFAULT_LOCALE, type Locale } from '@/i18n/config';

import { MOBILE_STRINGS, type MobileStrings } from './strings';

interface LocaleValue {
  readonly locale: Locale;
  readonly setLocale: (locale: Locale) => void;
  /** The website dictionary: canonical labels shared with the web app. */
  readonly dict: Dictionary;
  /** Strings that only the mobile app has. */
  readonly m: MobileStrings;
}

const LocaleContext = createContext<LocaleValue | null>(null);

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, change] = useState<Locale>(DEFAULT_LOCALE);
  const selected = useRef(false);
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem('ratatai-locale').then(saved => {
      if (active && !selected.current && (saved === 'ru' || saved === 'lt' || saved === 'en')) change(saved);
    }).catch(() => undefined);
    return () => {active = false};
  }, []);
  function setLocale(next: Locale) {
    selected.current = true;
    change(next);
    void AsyncStorage.setItem('ratatai-locale', next).catch(() => undefined);
  }

  const value = useMemo<LocaleValue>(
    () => ({ locale, setLocale, dict: getDictionary(locale), m: MOBILE_STRINGS[locale] }),
    [locale]
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleValue {
  const value = useContext(LocaleContext);
  if (value === null) throw new Error('useLocale must be used inside LocaleProvider');
  return value;
}
