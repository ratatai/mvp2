'use client';

import Image from 'next/image';
import { useState, useRef } from 'react';

import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ImageIcon, CloseIcon, SearchIcon,
} from '@/components/ui/icons';
import type { ListingImage } from '@/domain/listing.contract';
import { interpolate } from '@/i18n';
import type { Dictionary } from '@/i18n';

/**
 * Listing gallery.
 *
 * Images arrive already sorted (primary first, then by position). With no
 * photos at all the component shows a localized empty state rather than a
 * broken image or a stock picture.
 */
export function Gallery({
  images,
  title,
  dict,
}: {
  images: readonly ListingImage[];
  title: string;
  dict: Dictionary;
}) {
  const [index, setIndex] = useState(0);

  const viewer = useRef<HTMLDialogElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(false);
  const [open, setOpen] = useState(false);

  if (images.length === 0) {
    return (
      <div
        className="card flex aspect-[4/3] w-full flex-col items-center justify-center gap-3 text-ink-faint"
        role="img"
        aria-label={dict.listing.noImages}
      >
        <ImageIcon width={40} height={40} />
        <span className="text-sm">{dict.listing.noImages}</span>
      </div>
    );
  }

  const safeIndex = Math.min(index, images.length - 1);
  const current = images[safeIndex];
  if (current === undefined) return null;

  const toggleZoom = (x:number,y:number) => {
    setZoom(!zoom);
    requestAnimationFrame(()=>{
      const view=viewport.current;
      if (view) view.scrollTo(view.scrollWidth*x-view.clientWidth/2, view.scrollHeight*y-view.clientHeight/2);
    });
  };

  const go = (delta: number) => {
    setZoom(false);
    setIndex((value) => {
      const next = (value + delta + images.length) % images.length;
      return next;
    });
  };

  return (
    <section aria-label={dict.listing.gallery} className="space-y-3">
      <div
        className="relative aspect-[4/3] w-full overflow-hidden rounded-brand border border-line bg-bg-alt"
        onKeyDown={(event) => {
          if (event.key === 'ArrowLeft') {
            event.preventDefault();
            go(-1);
          }
          if (event.key === 'ArrowRight') {
            event.preventDefault();
            go(1);
          }
        }}
        tabIndex={0}
        role="group"
        aria-roledescription="carousel"
      >
        <button type="button" className="absolute inset-0 cursor-zoom-in"
          aria-haspopup="dialog" aria-label={dict.listing.zoomIn}
          onClick={() => {setOpen(true); viewer.current?.showModal();}}>
        <Image
          src={current.public_url}
          alt={interpolate(dict.listing.imageAlt, {
            title,
            index: safeIndex + 1,
          })}
          fill
          sizes="(max-width: 1024px) 100vw, 60vw"
          priority
          className="object-contain"
        />

          <span className="absolute right-2 top-2 rounded-full bg-black/70 p-3 text-white"><SearchIcon width={20} height={20} /></span>
        </button>
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label={dict.listing.previousImage}
              className="absolute left-2 top-1/2 flex min-h-touch min-w-touch -translate-y-1/2 items-center justify-center rounded-full border border-line bg-bg/80 text-ink backdrop-blur transition hover:bg-bg"
            >
              <ArrowLeftIcon />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label={dict.listing.nextImage}
              className="absolute right-2 top-1/2 flex min-h-touch min-w-touch -translate-y-1/2 items-center justify-center rounded-full border border-line bg-bg/80 text-ink backdrop-blur transition hover:bg-bg"
            >
              <ArrowRightIcon />
            </button>
            <p className="pointer-events-none absolute bottom-2 right-2 rounded-full bg-bg/80 px-2.5 py-1 text-xs text-ink-muted backdrop-blur">
              {safeIndex + 1} / {images.length}
            </p>
          </>
        )}
      </div>

      {images.length > 1 && (
        <ul className="flex w-full min-w-0 gap-2 overflow-x-auto pb-1">
          {images.map((image, position) => (
            <li key={image.id} className="flex-none">
              <button
                type="button"
                onClick={() => setIndex(position)}
                aria-label={interpolate(dict.listing.imageAlt, {
                  title,
                  index: position + 1,
                })}
                aria-current={position === safeIndex}
                className={`relative h-16 w-20 overflow-hidden rounded-lg border transition ${
                  position === safeIndex
                    ? 'border-brand'
                    : 'border-line hover:border-line-strong'
                }`}
              >
                <Image
                  src={image.public_url}
                  alt=""
                  fill
                  sizes="80px"
                  loading="lazy"
                  className="object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
      <dialog ref={viewer} aria-label={dict.listing.gallery}
        className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-black text-white backdrop:bg-black"
        onClose={() => { setOpen(false); setZoom(false); }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault();
            go(e.key === 'ArrowLeft' ? -1 : 1);
          }
        }}>
        {open && <div className="flex h-full flex-col">
          <div className="flex shrink-0 items-center justify-between gap-1 px-3 py-2">
            <span aria-live="polite" className="text-sm tabular-nums">{safeIndex+1} / {images.length}</span>
            {images.length > 1 && <>
              <button type="button" className="grid size-11 place-items-center" aria-label={dict.listing.previousImage} onClick={()=>go(-1)}><ArrowLeftIcon /></button>
              <button type="button" className="grid size-11 place-items-center" aria-label={dict.listing.nextImage} onClick={()=>go(1)}><ArrowRightIcon /></button>
            </>}
            <button type="button" className="size-11 text-xl" aria-label={zoom ? dict.listing.zoomOut : dict.listing.zoomIn}
              onClick={()=>toggleZoom(0.5,0.5)}>{zoom ? '−' : '+'}</button>
            <button type="button" className="grid size-11 place-items-center" aria-label={dict.common.close} onClick={()=>viewer.current?.close()}><CloseIcon /></button>
          </div>
          <div className="min-h-0 flex-1 overflow-auto overscroll-contain" ref={viewport}>
            <button type="button" aria-label={zoom ? dict.listing.zoomOut : dict.listing.zoomIn}
              className={zoom ? 'relative block h-[250%] w-[250%] cursor-zoom-out' : 'relative block h-full w-full cursor-zoom-in'}
              onClick={e=>{
                const rect=e.currentTarget.getBoundingClientRect();
                toggleZoom(e.detail ? (e.clientX-rect.left)/rect.width : 0.5,e.detail ? (e.clientY-rect.top)/rect.height : 0.5);
              }}>
              <Image key={current.id} src={current.public_url} alt={title} fill unoptimized className="object-contain" />
            </button>
          </div>
        </div>}
      </dialog>
    </section>
  );
}
