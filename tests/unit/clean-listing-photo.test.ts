import { expect, it, vi, afterEach } from 'vitest';
import { cleanListingPhoto, targetSize } from '@/lib/clean-listing-photo';

afterEach(() => vi.unstubAllGlobals());
it('keeps aspect ratio and never enlarges a photo', () => {
  expect(targetSize(4032, 3024)).toEqual({width:2560, height:1920});
  expect(targetSize(3024, 4032)).toEqual({width:1920, height:2560});
  expect(targetSize(1, 1)).toEqual({width:1, height:1});
  expect(() => targetSize(0, 5)).toThrow();
});
it.each([null, new Blob([]), new Blob(['invalid'], {type:'text/plain'})])(
  'rejects failed encodes without returning the original photo', async output => {
    const close = vi.fn();
    vi.stubGlobal('createImageBitmap', async () => ({width:10,height:20,close}));
    vi.stubGlobal('document',{createElement:()=>({
      getContext:()=>({drawImage:vi.fn()}),
      toBlob:(done:BlobCallback)=>done(output),
    })});
    await expect(cleanListingPhoto(new Blob(['private'],{type:'image/jpeg'}) as File)).rejects.toThrow();
    expect(close).toHaveBeenCalledOnce();
  });
