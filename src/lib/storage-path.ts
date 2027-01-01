/**
 * Pure checks for listing-image Storage paths.
 *
 * The browser uploads straight to Storage and then reports the object path to a
 * server action. That report is untrusted input: the path must sit in the
 * caller's own `<userId>/<listingId>/` folder, and the public URL stored next to
 * it is always rebuilt on the server, never taken from the client.
 */

const FILE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,120}$/;

/** True only for `<userId>/<listingId>/<plain file name>`. */
export function isOwnedStoragePath(
  path: unknown,
  userId: string,
  listingId: string
): path is string {
  if (typeof path !== 'string') return false;
  const prefix = `${userId}/${listingId}/`;
  if (!path.startsWith(prefix)) return false;
  const fileName = path.slice(prefix.length);
  return FILE_NAME.test(fileName) && !fileName.includes('..');
}

/** The public object URL Supabase serves for a path in a public bucket. */
export function publicUrlForPath(
  supabaseUrl: string,
  bucket: string,
  path: string
): string {
  const base = supabaseUrl.replace(/\/+$/, '');
  const encoded = path.split('/').map(encodeURIComponent).join('/');
  return `${base}/storage/v1/object/public/${bucket}/${encoded}`;
}
