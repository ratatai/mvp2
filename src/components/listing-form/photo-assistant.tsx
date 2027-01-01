'use client';
import { creditText } from '@/domain/credits';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { useEffect, useState } from 'react';
import { ALLOWED_IMAGE_MIME_TYPES, MAX_IMAGE_BYTES, MAX_IMAGES_PER_LISTING } from '@/domain/listing.contract';
import type { Locale } from '@/i18n/config';

export const copy = {
  ru: ['Создать объявление о шинах по фото', 'Выберите до 10 фото. Добавьте размер, DOT и замер крупным планом. При запуске уменьшенные копии и заметка отправятся в OpenAI.', 'Например, зимние б/у, 4 шт. по 40 €', 'Распознать', 'Проверьте маркировку, цену и замер. Заполните пропуски.', 'Не удалось прочитать фото. Проверьте формат и размер или заполните вручную.', 'Загрузить выбранные фото в объявление', 'Повторите через 30 секунд', '€ за штуку'],
  lt: ['Kurti padangų skelbimą iš nuotraukų', 'Iki 10 nuotraukų. Iš arti nufotografuokite dydį, DOT ir matuoklį. Pradėjus analizę sumažintos kopijos ir pastaba bus perduotos „OpenAI“.', 'Pvz., žieminės naudotos, 4 vnt. po 40 €', 'Atpažinti', 'Patikrinkite žymėjimą, kainą ir matmenis. Užpildykite trūkstamus laukus.', 'Nepavyko nuskaityti. Patikrinkite formatą ir dydį arba užpildykite ranka.', 'Įkelti pasirinktas nuotraukas į skelbimą', 'Bandykite po 30 sekundžių', '€ už vnt.'],
  en: ['Create a tyre listing from photos', 'Choose up to 10 photos including close-ups of size, DOT and gauge. Analysis sends resized copies and your note to OpenAI.', 'E.g. used winter tyres, 4 at €40 each', 'Analyse', 'Check markings, price and gauge. Fill in missing details.', 'Unable to read photos. Check format and size or fill in manually.', 'Upload selected photos to listing', 'Retry in 30 seconds', '€ each']
} as const;

async function resize(file: File) {
  if (file.size > MAX_IMAGE_BYTES || !(ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(file.type)) throw Error();
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw Error();
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.78);
  } finally { bitmap.close(); }
}

export function PhotoAssistant({locale, ready, busy, setBusy}: {
  locale: Locale; busy: boolean; setBusy: (busy: boolean) => void;
  ready: (files: File[], values: Record<string,string>, unit?: number, conflicts?: string[]) => void;
}) {
  const t = copy[locale];
  const credits = creditText[locale];
  const [metered, setMetered] = useState<boolean>();
  useEffect(()=>{
    async function check() {
      const {data,error} = await createSupabaseBrowserClient().rpc('agent_credits',{action:'wallet'});
      if (error || !data || typeof data!=='object' || !('entries' in data) || !Array.isArray(data.entries)) throw Error();
      setMetered(data.entries.length>0);
    }
    check().catch(()=>show(t[5]));
  },[t]);
  const [files, select] = useState<File[]>([]);
  const [note, edit] = useState('');
  const [error, show] = useState('');
  async function analyse() {
    setBusy(true);
    show('');
    try {
      const photos: string[] = [];
      for (const file of files) photos.push(await resize(file));
      const response = await fetch('/api/tire-photo', {
        method:'POST', headers:{'Content-Type':'application/json','X-Ratatai':'photo'},
        body: JSON.stringify({photos,note})
      });
      if (response.status === 409) return show(credits.low);
      if (response.status === 429) return show(t[7]);
      if (!response.ok) {
        const problem = await response.json().catch(() => null);
        return show(t[5] + ' (' + (problem?.reason ?? response.status) + ')');
      }
      const draft = await response.json();
      ready(files, draft.values, draft.unit, draft.conflicts);
    } catch { show(t[5]); } finally { setBusy(false); }
  }
  return <details className="card p-4">
    <summary className="cursor-pointer font-bold text-brand">{t[0]}</summary>
    <div className="mt-4 space-y-3">
      <label className="block text-sm">{t[1]}
        <input className="field mt-2" type="file" multiple accept={ALLOWED_IMAGE_MIME_TYPES.join(',')}
          disabled={busy} onChange={e => select(Array.from(e.target.files ?? []))} />
      </label>
      <textarea className="field" placeholder={t[2]} aria-label={t[2]} maxLength={400}
        disabled={busy} value={note} onChange={e => edit(e.target.value)} />
      <p className="text-sm text-ink-muted">{metered===undefined ? "…" : metered ? credits.cost : credits.free}</p>
      <button className="btn-primary" type="button" disabled={metered===undefined || busy || !files.length || files.length > MAX_IMAGES_PER_LISTING}
        onClick={() => void analyse()}>{busy ? '…' : t[3]}</button>
      {error && <p role="alert">{error}</p>}
    </div>
  </details>;
}
