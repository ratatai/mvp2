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

export function photoDraft(raw: unknown, note: string) {
  const conflicts = z.object({
    conflicts: z.array(z.enum(['identity','size','dot','tread','terms'])).max(5).optional()
  }).parse(raw).conflicts ?? [];
  const disputed = {
    identity: ['brand','model'], size: ['width','aspect_ratio','diameter','load_index','speed_index'],
    dot: ['dot'], tread: ['tread_depth'], terms: ['quantity','unit_eur','total_eur']
  } as const;
  const data = facts.parse(raw);
  for (const group of conflicts) {
    for (const key of disputed[group]) delete data[key];
  }
  if (!note.trim()) {
    delete data.condition;
    delete data.quantity;
    delete data.total_eur;
    delete data.unit_eur;
    delete data.season;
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
  // A lot total is not an item price. Do not divide or multiply the seller's input.
  if (unit_eur && (total_eur === undefined || calculated === total_eur)) {
    values.price = String(unit_eur);
  } else if (total_eur !== undefined) {
    conflicts.push('terms');
  }
  if (calculated && total_eur && calculated !== total_eur) {
    delete values.quantity;
  }
  return { values, ...(conflicts.length ? { conflicts: [...new Set(conflicts)] } : {}), unit: values.price ? unit_eur : undefined };
}

export function pilotAllowed(id: string) {
  return Boolean(process.env.OPENAI_API_KEY && process.env.RATATAI_PILOT_ID === id);
}
