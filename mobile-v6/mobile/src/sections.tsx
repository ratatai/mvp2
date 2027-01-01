import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Text, View, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { parseFilters } from '@/domain/filters';
import { quotePrice } from '@/domain/pricing';
import { formatTireSize } from '@/domain/listing.validation';
import { parsePastedTireSize } from '@/lib/search';
import { useLocale } from './i18n/locale';
import { useMarket } from './store';
import { ui, Page, Button, Field, CompareButton } from './ui';
import { ListingCard } from './components/ListingCard';
import type { CatalogItem } from './demo/catalog';
import { StockEditor } from './StockEditor';
import { Sell } from './sell';

export function Nav({ tab, change }: { tab: number; change: (n: number) => void }) {
  const { t, alerts } = useMarket();
  const { dict } = useLocale();
  const icons = ['search', 'heart-outline', 'add', 'chatbubble-outline', 'person-outline'] as const;
  const labels = [
    dict.common.search,
    t('Избранное', 'Įsiminti', 'Saved'),
    t('Продать', 'Parduoti', 'Sell'),
    t('Чаты', 'Žinutės', 'Chats'),
    dict.nav.profile,
  ];
  return (
    <View
      style={{
        flexDirection: 'row',
        borderTopColor: '#30313a',
        borderTopWidth: 1,
        paddingVertical: 5,
      }}
    >
      {icons.map((icon, n) => (
        <Pressable
          key={icon}
          accessibilityRole="tab"
          accessibilityState={{ selected: n === tab }}
          onPress={() => change(n)}
          style={{ flex: 1, alignItems: 'center', gap: 3 }}
        >
          <View
            style={{
              backgroundColor: n === 2 ? '#e11d2a' : 'transparent',
              borderRadius: 13,
              width: 43,
              height: 33,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons
              name={icon}
              size={n === 2 ? 29 : 22}
              color={tab === n && n !== 2 ? '#ff515d' : 'white'}
            />
            {n === 1 && alerts.some((a) => a.added > 0) && (
              <View
                style={{
                  position: 'absolute',
                  right: 5,
                  top: 2,
                  width: 9,
                  height: 9,
                  borderRadius: 6,
                  backgroundColor: '#ff515d',
                }}
              />
            )}
          </View>
          <Text
            style={{ fontSize: 11, color: tab === n ? '#ff626e' : '#c6c8cf', fontWeight: '600' }}
          >
            {labels[n]}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
export function Cards({ list }: { list: CatalogItem[] }) {
  const router = useRouter();
  return (
    <>
      {list.map((i) => (
        <ListingCard
          key={i.listing.slug}
          item={{ ...i, quote: quotePrice(i.terms) }}
          onPress={() =>
            router.push({ pathname: '/listing/[slug]', params: { slug: i.listing.slug } })
          }
        />
      ))}
    </>
  );
}
export function Garage({ choose }: { choose: (s: string) => void }) {
  const { state, set, t } = useMarket();
  const { dict } = useLocale();
  const [name, update] = useState(''),
    [size, resize] = useState('');
  const parsed = parsePastedTireSize(size);
  return (
    <View style={ui.box}>
      <Text style={ui.strong}>{t('Мой автомобиль', 'Mano automobilis', 'My vehicle')}</Text>
      <Text style={ui.text}>
        {t(
          'Сохрани размер с таблички автомобиля. Выбери машину для поиска по размеру шин.',
          'Išsaugokite dydį iš automobilio lentelės ir pasirinkite automobilį paieškai.',
          'Save the size from the vehicle label. Choose a car to search by tyre size.',
        )}
      </Text>
      {Object.entries(state.cars).map(([car, value]) => (
        <View key={car} style={ui.row}>
          <Button label={car + ' · ' + value} press={() => choose(value)} />
          <Button
            label="×"
            press={() =>
              set((old) => {
                const cars = { ...old.cars };
                delete cars[car];
                return { ...old, cars };
              })
            }
          />
        </View>
      ))}
      <Field
        label={t('Марка и модель', 'Markė ir modelis', 'Make and model')}
        value={name}
        onChangeText={update}
        placeholder="Audi Q5"
      />
      <Field label={dict.specs.size} value={size} onChangeText={resize} placeholder="235/55 R18" />
      {name.trim() && parsed ? (
        <Button
          primary
          label={dict.common.save}
          press={() => {
            const value = formatTireSize(parsed);
            set((old) => ({ ...old, cars: { ...old.cars, [name.trim()]: value } }));
            choose(value);
          }}
        />
      ) : null}
    </View>
  );
}
export function Section({ tab, change }: { tab: number; change: (n: number) => void }) {
  const { state, set, alerts, watch, items, t } = useMarket();
  const { dict } = useLocale();
  const router = useRouter();
  const [name, update] = useState(state.name);
  if (tab === 2) return <Sell />;
  if (tab === 1)
    return (
      <Page>
        <Text style={ui.title}>{t('Избранное', 'Įsiminti', 'Saved')}</Text>
        <CompareButton />
        <Text style={ui.strong}>
          {t('Подписки на поиск', 'Išsaugotos paieškos', 'Saved searches')}
        </Text>
        {!alerts.length && (
          <Text style={ui.text}>
            {t(
              'Сохрани поиск в каталоге. Новые совпадения появятся здесь.',
              'Išsaugokite paiešką kataloge. Čia matysite naujus rezultatus.',
              'Save a search in the catalog to see new matches here.',
            )}
          </Text>
        )}
        {alerts.map(({ query, added }) => {
          const params = Object.fromEntries(new URLSearchParams(query).entries());
          const f = parseFilters(params);
          const summary = [
            dict.category[f.category || 'padangos'],
            f.width,
            f.aspectRatio,
            f.diameter && 'R' + f.diameter,
            f.q,
            f.pcd,
            f.etMin !== undefined && 'ET' + f.etMin,
            f.cb && 'CB' + f.cb,
            f.season && dict.season[f.season],
            f.city,
            f.quantity && f.quantity + ' ' + dict.common.pieces,
            f.priceMax !== undefined && '≤ ' + f.priceMax + ' €',
            f.yearMin && f.yearMin + '+',
            f.treadDepthMin && f.treadDepthMin + ' mm+',
          ]
            .filter(Boolean)
            .join(' · ');
          return (
            <View style={ui.box} key={query}>
              <Text style={ui.strong}>{summary}</Text>
              <View style={ui.row}>
                <Button
                  primary
                  label={dict.common.search + ' · +' + added}
                  press={() => {
                    watch(query);
                    router.push({ pathname: '/results', params });
                  }}
                />
                <Button label={dict.common.delete} press={() => watch(query, true)} />
              </View>
            </View>
          );
        })}
        <Cards list={items.filter((i) => state.favorites.includes(i.listing.slug))} />
        <Button label={dict.nav.catalog} press={() => change(0)} />
      </Page>
    );
  if (tab === 3)
    return (
      <Page>
        <Text style={ui.title}>{t('Сообщения', 'Žinutės', 'Messages')}</Text>
        <Text style={ui.text}>
          {t(
            'Демо на этом устройстве. Начни диалог из объявления.',
            'Vietinė demonstracija. Rašykite iš skelbimo.',
            'Local demo. Start a conversation from a listing.',
          )}
        </Text>
        {Object.entries(state.messages)
          .reverse()
          .map(([slug, lines]) => (
            <Pressable
              key={slug}
              style={ui.box}
              onPress={() => router.push({ pathname: '/chat', params: { slug } })}
            >
              <Text style={ui.strong}>
                {items.find((i) => i.listing.slug === slug)?.listing.title}
              </Text>
              <Text style={ui.text}>{lines.at(-1)}</Text>
            </Pressable>
          ))}
      </Page>
    );
  return (
    <Page>
      <Text style={ui.title}>{dict.nav.profile}</Text>
      <Button label={t("Каталог сайта · JSON", "Svetainės katalogas · JSON", "Website catalog · JSON")} press={()=>router.push("/site-catalog")}/>
      <Text style={ui.text}>
        {t('Локальный демопрофиль', 'Vietinis demonstracinis profilis', 'Local demo profile')}
      </Text>
      <Button primary={state.stockOnly}
        label={state.stockOnly ? t('Показать демопримеры в каталоге','Rodyti pavyzdžius kataloge','Show catalog examples') : t('Только мой склад','Tik mano prekės','My stock only')}
        press={()=>set(old=>({...old,stockOnly:!old.stockOnly}))}/>
      <Field label={dict.listing.seller} value={name} onChangeText={update} />
      <Button
        label={dict.common.save}
        press={() => {
          if (name.trim()) set((old) => ({ ...old, name: name.trim() }));
        }}
      />
      <Text style={ui.strong}>
        {state.name} · {dict.nav.myListings} ({state.mine.length})
      </Text>
      <Button label={dict.nav.createListing} primary press={() => change(2)} />
      <Button
        label={t('Импорт склада · CSV', 'Sandėlio importas · CSV', 'Inventory import · CSV')}
        press={() => router.push('/import')}
      />
      {state.mine.map((l) => (
        <View key={l.slug} style={ui.box}>
          <Pressable accessibilityRole="button" onPress={()=>router.push({pathname:'/listing/[slug]',params:{slug:l.slug}})}>
            <Text style={ui.strong}>{l.title}  ›</Text>
          </Pressable>
          <StockEditor key={l.status} row={l}/>
          <Button
            label={
              l.status === 'active'
                ? t('Отметить проданным', 'Pažymėti parduotu', 'Mark sold')
                : t('Вернуть в продажу', 'Vėl parduoti', 'Relist')
            }
            press={() =>
              set((old) => ({
                ...old,
                mine: old.mine.map((x) =>
                  x.slug === l.slug
                    ? { ...x, status: x.status === 'active' ? 'sold' : 'active' }
                    : x,
                ),
              }))
            }
          />
        </View>
      ))}
    </Page>
  );
}
