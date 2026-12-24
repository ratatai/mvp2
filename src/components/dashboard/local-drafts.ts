import { z } from 'zod';
import { LISTING_CATEGORIES } from '@/domain/canonical';

const draft = z.object({
  id: z.string().uuid(), category: z.enum(LISTING_CATEGORIES),
  updated_at: z.string().datetime(), values: z.record(z.string(), z.string()),
  step: z.union([z.literal(1), z.literal(2), z.literal(3)])
});
export type LocalDraft = z.infer<typeof draft>;
const prefix = (owner:string) => 'ratatai:draft:v1:' + owner + ':';

export function readDrafts(owner:string): LocalDraft[] {
  const result: LocalDraft[] = [];
  for (const key of Object.keys(localStorage)) {
    if (!key.startsWith(prefix(owner))) continue;
    try {
      const item = draft.parse(JSON.parse(localStorage.getItem(key) ?? 'null'));
      if (key === prefix(owner) + item.id) result.push(item);
    } catch { /* Invalid entries must not hide other drafts. */ }
  }
  return result;
}
export function writeDraft(owner:string, item:LocalDraft) {
  localStorage.setItem(prefix(owner) + item.id, JSON.stringify(draft.parse(item)));
}
export function discardDraft(owner:string, id:string) {
  localStorage.removeItem(prefix(owner) + id);
}
