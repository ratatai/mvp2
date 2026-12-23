import { z } from 'zod';
import { TIRE_SEASONS, LISTING_CONDITIONS } from './canonical';

const label = z.string().trim().min(1).max(60).regex(/^[\p{L}\p{N} .+&()/’-]+$/u);
const number = (min: number, max: number) => z.number().int().min(min).max(max);
const facts = z.object({
  brand: label, model: label, width: number(105,405), aspect_ratio: number(20,95),
  diameter: number(10,26), season: z.enum(TIRE_SEASONS),
  dot: z.string().regex(/^(0[1-9]|[1-4]\d|5[0-3])\d{2}$/),
  tread_depth: z.number().min(0).max(20), load_index: number(20,130),
  speed_index: z.string().regex(/^[A-Z]$/),
  condition: z.enum(LISTING_CONDITIONS), quantity: number(1,100),
  unit_eur: z.number().positive().max(1000000).multipleOf(0.01),
  total_eur: z.number().positive().max(1000000).multipleOf(0.01)
}).partial();

// Require a single explicit count. Leave ambiguous or unsupported wording
// for manual entry; a photo count, a tyre size or "set" is not a quantity.
function confirmsQuantity(note: string, quantity: number) {
  const counts = note.matchAll(
    /(?:^|[\s(])(\d{1,3})\s*(?:шт(?:ук[аи]?)?|vnt|pcs?|tyres?|tires?|padangos|padangų|шины|шин|(?:по|po|at|[xх×])(?=\s+€?\d))(?![\p{L}\p{N}])/giu
  );
  const matches = Array.from(counts);
  return matches.length === 1 && Number(matches[0]?.[1]) === quantity;
}

export function photoDraft(raw: unknown, note: string) {
  const data = facts.parse(raw);
  if (!note.trim()) {
    delete data.condition;
    delete data.quantity;
    delete data.total_eur;
    delete data.unit_eur;
    delete data.season;
  }
  if (data.quantity !== undefined && !confirmsQuantity(note, data.quantity)) {
    delete data.quantity;
    delete data.total_eur;
  }
  const { unit_eur, total_eur, ...specs } = data;
  const values: Record<string,string> = {};
  for (const [key,value] of Object.entries(specs)) {
    if (value !== undefined) values[key] = String(value);
  }
  if (data.dot) {
    const year = 2000 + Number(data.dot.slice(-2));
    if (year <= new Date().getFullYear()) values.manufacturing_year = String(year);
    else delete values.dot;
  }
  const calculated = unit_eur && data.quantity
    ? Math.round(unit_eur * 100) * data.quantity / 100 : undefined;
  const total = total_eur ?? calculated;
  if (total && (!calculated || calculated === total)) values.price = String(total);
  return { values, unit: total_eur === undefined ? unit_eur : undefined };
}

export function pilotAllowed(id: string) {
  return Boolean(process.env.OPENAI_API_KEY && process.env.RATATAI_PILOT_ID === id);
}
