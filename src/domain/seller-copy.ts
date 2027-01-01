import type { ListingCategory } from './canonical';
import type { Dictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';

type Fields = Readonly<Record<string, string>>;
const copy = {
  lt: ['Parduodu', 'Patikrinkite', 'Skelbimo pagalbininkas', 'Užpildyti tuščius laukus'],
  ru: ['Продаю', 'Проверьте', 'Помощник продавца', 'Заполнить пустые поля'],
  en: ['For sale', 'Check', 'Seller assistant', 'Fill empty fields'],
} as const;

export function sellerCopy(category: ListingCategory, v: Fields, dict: Dictionary, locale: Locale) {
  const labels = copy[locale];
  const clean = (key: string) => (v[key] || '').trim().replace(/\s+/g, ' ');
  const wheels = category === 'komplektiniai_ratai';
  const tire = (key: string) => clean((wheels ? 'tire.' : '') + key);
  const rim = (key: string) => clean((wheels ? 'rim.' : '') + key);
  const join = (list: string[], sep = ' ') => list.filter(Boolean).join(sep);
  const section = (name: string, value: string) => join([name, value], ' — ');
  const numeric = (value: string) => value.replace('.', locale === 'en' ? '.' : ',');
  const mm = locale === 'ru' ? ' мм' : ' mm';
  const details: string[] = [];
  const check: string[] = [];
  const headings: string[] = [];
  const compact: string[] = [];
  const sizes: string[] = [];
  if (category !== 'ratlankiai') {
    const size = ['width','aspect_ratio','diameter'].every(k => /^\d+$/.test(tire(k)))
      ? tire('width') + '/' + tire('aspect_ratio') + ' R' + tire('diameter') : '';
    const name = join([tire('brand'), tire('model'), size]);
    compact.push(join([tire('brand'), size]));
    sizes.push(size);
    headings.push(name);
    const season = tire('season');
    const seasonName = ['winter','summer','all_season'].includes(season)
      ? dict.season[season as keyof typeof dict.season] : '';
    const depth = tire('tread_depth');
    const dot = tire('dot');
    const year = tire('manufacturing_year');
    const validDot = /^(0[1-9]|[1-4]\d|5[0-3])\d{2}$/.test(dot);
    const conflict = dot && (!validDot || (year && year.slice(-2) !== dot.slice(-2)));
    if (!size) check.push(dict.category.padangos + ' · ' + dict.specs.diameter);
    if (!depth && clean('condition') === 'used') check.push(dict.specs.tread_depth);
    if (!dot || conflict) check.push('DOT');
    details.push(section(wheels ? dict.category.padangos : name, join([wheels ? name : '', seasonName,
      depth && section(dict.specs.tread_depth, numeric(depth) + mm),
      !conflict && dot ? 'DOT ' + dot : '',
      !conflict && year ? section(dict.specs.manufacturing_year, year) : '',
    ], ' · ')));
  }
  if (category !== 'padangos') {
    const diameter = rim('diameter');
    const mismatch = wheels && diameter && tire('diameter') && diameter !== tire('diameter');
    if (mismatch) check.push(dict.specs.diameter);
    const fit = join([diameter && !mismatch ? 'R' + diameter : '', rim('pcd')]);
    const name = join([rim('brand'), rim('model'), fit]);
    compact.push(join([rim('brand'), fit]));
    sizes.push(fit);
    headings.push(name);
    details.push(section(wheels ? dict.category.ratlankiai : name, join([wheels ? name : '',
      rim('rim_width') && numeric(rim('rim_width')) + 'J',
      rim('et') && 'ET ' + rim('et'), rim('cb') && 'CB ' + numeric(rim('cb')) + mm,
    ], ' · ')));
    for (const field of ['pcd','et','cb'] as const) if (!rim(field)) check.push(dict.specs[field]);
  }
  // Drop whole fields, never part of a diameter or bolt pattern.
  const title = [headings, compact, sizes]
    .map(parts => join(parts, ' + '))
    .find(candidate => candidate.length <= 140) ?? '';
  const condition = clean('condition');
  const quantity = clean('quantity');
  const kind = category === 'padangos' ? 0 : category === 'ratlankiai' ? 1 : 2;
  const noun = {
    lt: ['padangas','ratlankius','ratus su padangomis'],
    ru: ['шины','диски','колёса в сборе'],
    en: ['tyres','rims','complete wheels'],
  }[locale][kind]!;
  const adjective = locale === 'lt'
    ? (condition === 'new' ? (kind === 0 ? 'naujas' : 'naujus')
      : condition === 'used' ? (kind === 0 ? 'naudotas' : 'naudotus') : '')
    : condition === 'new' || condition === 'used' ? dict.condition[condition].toLowerCase() : '';
  const single = {
    lt: ['padangą','ratlankį','ratą su padanga'],
    ru: ['шину','диск','колесо в сборе'],
    en: ['a tyre','a rim','a complete wheel'],
  }[locale][kind]!;
  const intro = join([quantity === '1' ? join([labels[0], locale === 'en' ? '–' : '', single])
    : join([labels[0], locale === 'en' ? '–' : '', adjective, noun]),
    /^[1-9]\d?$|^100$/.test(quantity) ? quantity + ' ' + dict.common.pieces : '',
    clean('city')], ' · ');
  // Existing listings mix total and unit prices. Never turn a stored amount into a claim.
  const description = title ? join([intro, ...details], '\n') : '';
  return { title, description, check, labels };
}

export function fillMissing(v: Fields, draft: Pick<ReturnType<typeof sellerCopy>, 'title'|'description'>) {
  return { ...v, title: v.title?.trim() ? v.title : draft.title,
    description: v.description?.trim() ? v.description : draft.description };
}
