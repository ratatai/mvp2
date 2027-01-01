import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useState, useMemo, useEffect, type ReactNode } from 'react';
import { Text } from 'react-native';
import type { Listing } from '@/domain/listing.contract';
import { filtersToSearchParams, parseFilters, type CatalogFilters } from '@/domain/filters';
import { examples, catalogItem } from './market';
import { applyFilters, splitByAvailability } from './demo/catalog';
import { useLocale } from './i18n/locale';

type State = {
  stockOnly: boolean;
  favorites: string[];
  compare: string[];
  mine: Listing[];
  messages: Record<string, string[]>;
  watch: Record<string, string[]>;
  cars: Record<string, string>;
  name: string;
};
const empty: State = {
  stockOnly: false,
  favorites: [],
  compare: [],
  mine: [],
  messages: {},
  watch: {},
  cars: {},
  name: 'RATATAI',
};
const key = 'ratatai-v4-local';
let writes = Promise.resolve();
function useData() {
  const { locale } = useLocale();
  const t = (ru: string, lt: string, en: string) =>
    locale === 'ru' ? ru : locale === 'lt' ? lt : en;
  const [state, set] = useState(empty);
  const [ready, load] = useState(false);
  const [failed, fail] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem(key)
      .then((value) => {
        if (value) set({ ...empty, ...JSON.parse(value) });
      })
      .catch(() => fail(true))
      .finally(() => load(true));
  }, []);
  useEffect(() => {
    if (!ready || failed) return;
    writes = writes
      .then(() => AsyncStorage.setItem(key, JSON.stringify(state)))
      .catch(() => fail(true));
  }, [state, ready, failed]);
  const items = useMemo(() => [...state.mine, ...examples].map(catalogItem), [state.mine]);
  const catalog = useMemo(() => items.filter((i) => i.listing.status === 'active' && (!state.stockOnly || i.listing.slug.startsWith('local-'))), [items, state.stockOnly]);
  function toggle(field: 'favorites' | 'compare', slug: string) {
    set((prev) => {
      const list = prev[field];
      return {
        ...prev,
        [field]: list.includes(slug) ? list.filter((s) => s !== slug) : [...list, slug],
      };
    });
  }
  const searchKey = (filters: CatalogFilters) =>
    filtersToSearchParams({ ...filters, sort: 'newest' }).toString();
  function matches(query: string) {
    const filters = parseFilters(Object.fromEntries(new URLSearchParams(query).entries()));
    return splitByAvailability(applyFilters(catalog, filters), filters.quantity).direct.map(
      (i) => i.listing.slug,
    );
  }
  function watch(query: string, remove = false) {
    const ids = matches(query);
    set((prev) => {
      const watch = { ...prev.watch };
      if (remove) delete watch[query];
      else watch[query] = ids;
      return { ...prev, watch };
    });
  }
  const alerts = Object.entries(state.watch).map(([query, seen]) => ({
    query,
    added: matches(query).filter((id) => !seen.includes(id)).length,
  }));
  function publish(rows: Listing[]) {
    set((prev) => {
      const ids = new Set(prev.mine.map((l) => l.id));
      const fresh = rows.filter((l) => {
        if (ids.has(l.id)) return false;
        ids.add(l.id);
        return true;
      });
      return { ...prev, mine: [...fresh, ...prev.mine] };
    });
  }
  return {
    t,
    state,
    set,
    items,
    catalog,
    toggle,
    searchKey,
    watch,
    alerts,
    publish,
    ready,
    failed,
  };
}
const Context = createContext<ReturnType<typeof useData> | null>(null);
export function MarketProvider({ children }: { children: ReactNode }) {
  const value = useData();
  return (
    <Context.Provider value={value}>
      {value.failed && (
        <Text style={{ color: 'orange' }}>
          {value.t('Хранилище недоступно', 'Saugykla nepasiekiama', 'Storage unavailable')}
        </Text>
      )}
      {value.ready && children}
    </Context.Provider>
  );
}
export function useMarket() {
  return useContext(Context)!;
}
