import type { SupabaseClient } from '@supabase/supabase-js';

import { PUBLIC_MODERATION_STATUS, PUBLIC_STATUS } from '@/domain/canonical';
import type { Database } from '@/lib/supabase/database.types';

/**
 * Only a successful empty public query proves absence. Errors and slow
 * responses fall through to the normal listing page and its error boundary.
 * Keep this module independent of next/headers for the middleware runtime.
 */
export async function isMissingPublicListing(
  client: SupabaseClient<Database>,
  slug: string
): Promise<boolean> {
  try {
    const { data, error } = await client
      .from('listings')
      .select('id')
      .eq('slug', slug)
      .eq('status', PUBLIC_STATUS)
      .eq('moderation_status', PUBLIC_MODERATION_STATUS)
      .limit(1)
      .abortSignal(AbortSignal.timeout(2500))
      .retry(false);
    return error === null && Array.isArray(data) && data.length === 0;
  } catch {
    return false;
  }
}
