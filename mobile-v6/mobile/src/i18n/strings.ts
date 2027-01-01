/**
 * Strings that exist only in the mobile prototype. Everything that already
 * has a translation on the website (seasons, conditions, spec labels, sort
 * options) is read from the shared dictionaries in ../src/i18n instead.
 *
 * `lt` defines the shape; `ru` and `en` are typed against it, so a missing key
 * is a type error — the same rule the website dictionaries follow.
 */
const lt = {
  sizeTitle: 'Padangos dydis',
  pasteHint: 'Įklijuokite 235/55 R18',
  any: 'Visi',
  allListings: 'Visi skelbimai',
  recent: 'Naujausi',
  other: 'Papildomai',
  pasteDone: 'Dydis atpažintas: {size}',
  quantityTitle: 'Kiek reikia',
  quantityAny: 'Bet kiek',
  pieces: '{n} vnt.',
  cityAll: 'Visi miestai',
  seasonAny: 'Visi sezonai',
  showResults: 'Rodyti skelbimus: {count}',
  perItem: '{price} už vnt.',
  inStock: 'Yra {n} vnt.',
  onlyWholeTitle: 'Parduodama tik kitu kiekiu',
  onlyWholeNote: 'Ieškojote {wanted} vnt., parduodama {n} vnt.',
  demoBanner: 'Demonstraciniai duomenys',
  emptyTitle: 'Pagal šiuos filtrus skelbimų nėra',
  emptyHint: 'Patikrinkite dydį arba pašalinkite vieną filtrą.',
  photoCounter: '{index} / {total}',
  zoomIn: 'Priartinti',
  zoomOut: 'Atitolinti',
  demoCall: 'Demonstracinis skelbimas — skambutis neatliekamas',
  openPhoto: 'Atidaryti nuotrauką per visą ekraną',
  listingMissing: 'Skelbimas nerastas',
};

type Strings = typeof lt;

const ru: Strings = {
  sizeTitle: 'Размер шины',
  pasteHint: 'Вставьте размер целиком, например 235/55 R18',
  any: 'Все',
  allListings: 'Все объявления',
  recent: 'По дате',
  other: 'Ещё',
  pasteDone: 'Размер распознан: {size}',
  quantityTitle: 'Сколько нужно',
  quantityAny: 'Любое',
  pieces: '{n} шт.',
  cityAll: 'Все города',
  seasonAny: 'Все сезоны',
  showResults: 'Показать объявления: {count}',
  perItem: '{price} за шт.',
  inStock: 'В наличии {n} шт.',
  onlyWholeTitle: 'Другое количество',
  onlyWholeNote: 'Вы искали {wanted} шт., продаётся {n} шт.',
  demoBanner: 'Демо-данные',
  emptyTitle: 'По этим фильтрам объявлений нет',
  emptyHint: 'Проверьте размер или снимите один из фильтров.',
  photoCounter: '{index} / {total}',
  zoomIn: 'Увеличить',
  zoomOut: 'Уменьшить',
  demoCall: 'Демо-объявление — звонок не выполняется',
  openPhoto: 'Открыть фото на весь экран',
  listingMissing: 'Объявление не найдено',
};

const en: Strings = {
  sizeTitle: 'Tyre size',
  pasteHint: 'Paste a size, e.g. 235/55 R18',
  any: 'All',
  allListings: 'All listings',
  recent: 'Newest',
  other: 'More',
  pasteDone: 'Size recognised: {size}',
  quantityTitle: 'How many',
  quantityAny: 'Any',
  pieces: '{n} pcs',
  cityAll: 'All cities',
  seasonAny: 'All seasons',
  showResults: 'Show listings: {count}',
  perItem: '{price} each',
  inStock: '{n} available',
  onlyWholeTitle: 'Sold only in a different quantity',
  onlyWholeNote: 'You asked for {wanted}, sold as {n}.',
  demoBanner: 'Demo data',
  emptyTitle: 'No listings match these filters',
  emptyHint: 'Check the size or remove a filter.',
  photoCounter: '{index} / {total}',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  demoCall: 'Demo listing — no call is placed',
  openPhoto: 'Open photo full screen',
  listingMissing: 'Listing not found',
};

export type MobileStrings = Strings;
export const MOBILE_STRINGS = { lt, ru, en } as const;
