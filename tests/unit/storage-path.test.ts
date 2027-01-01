import { describe, expect, it } from 'vitest';

import { isOwnedStoragePath, publicUrlForPath } from '@/lib/storage-path';

const USER = '11111111-1111-4111-8111-111111111111';
const OTHER = '22222222-2222-4222-8222-222222222222';
const LISTING = '33333333-3333-4333-8333-333333333333';

describe('listing image storage paths', () => {
  it.each([`${USER}/${LISTING}/a.jpg`, `${USER}/${LISTING}/9f2c-1.webp`])(
    'accepts the owner folder path %s',
    (path) => {
      expect(isOwnedStoragePath(path, USER, LISTING)).toBe(true);
    }
  );

  it.each([
    `${OTHER}/${LISTING}/a.jpg`,
    `${USER}/44444444-4444-4444-8444-444444444444/a.jpg`,
    `${USER}/${LISTING}/`,
    `${USER}/${LISTING}/sub/a.jpg`,
    `${USER}/${LISTING}/../a.jpg`,
    `${USER}/${LISTING}/a..jpg`,
    `/${USER}/${LISTING}/a.jpg`,
    `${USER}/${LISTING}/a b.jpg`,
    `${USER}/${LISTING}/a.jpg?x=1`,
    'https://example.invalid/a.jpg',
    '',
    null,
    undefined,
    42,
  ])('rejects %s', (path) => {
    expect(isOwnedStoragePath(path, USER, LISTING)).toBe(false);
  });

  it('builds the public URL on the project host, ignoring trailing slashes', () => {
    expect(
      publicUrlForPath('https://project.supabase.test/', 'listing-images', `${USER}/${LISTING}/a.jpg`)
    ).toBe(
      `https://project.supabase.test/storage/v1/object/public/listing-images/${USER}/${LISTING}/a.jpg`
    );
  });
});
