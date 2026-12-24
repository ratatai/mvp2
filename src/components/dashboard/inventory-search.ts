import type { Listing } from '@/domain/listing.contract';

// Stored wheels have nested specs; unfinished forms use dotted field names.
export function indexSpecs(specs: Listing['specs'] | Record<string, string>) {
  const raw = specs as Record<string, unknown>;
  function field(group: 'tire' | 'rim', name: string) {
    const nested = raw[group];
    if (nested && typeof nested === 'object') return (nested as Record<string, unknown>)[name];
    return raw[group + '.' + name] ?? raw[name];
  }
  const tire = (name: string) => field('tire', name);
  const rim = (name: string) => field('rim', name);
  const diameter = tire('diameter') || rim('diameter');
  const et = rim('et');
  return [
    tire('brand'), tire('model'), tire('dot'), rim('brand'), rim('model'), rim('pcd'),
    diameter && 'R' + diameter, [tire('width'), tire('aspect_ratio'), diameter].join(''),
    rim('rim_width') && rim('rim_width') + 'J', rim('cb') && 'CB' + rim('cb'),
    et != null && et !== '' && 'ET' + et,
  ].filter(Boolean).join(' ');
}

function searchable(value: string) {
  return value.toLowerCase()
    .replace(/р(?=\d)/g, 'r').replace(/[×х](?=\d)/g, 'x')
    .replace(/(\d)r(?=\d)/g, '$1')
    .replace(/[\s/.,]|(?<!et)-/g, '');
}

export function matchesInventory(text: string, query: string) {
  const haystack = searchable(text);
  return query.trim().split(/\s+/).every(word => haystack.includes(searchable(word)));
}
