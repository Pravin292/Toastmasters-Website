import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { mediaUrl, type PublicPhoto } from '../../lib/api';

/**
 * Full-screen viewing for an album: arrow keys and on-screen buttons for previous and next, swipe on touch screens,
 * Escape or the close button to leave. Focus stays inside while it is open and returns to the photograph afterwards.
 */
export function Lightbox({ photos, index, title, onClose, onIndex }: { photos: PublicPhoto[]; index: number; title: string; onClose: () => void; onIndex: (i: number) => void }) {
  const dialog = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const touch = useRef<number | null>(null);
  const [loaded, setLoaded] = useState(false);
  const photo = photos[index];
  const go = useCallback((d: number) => onIndex((index + d + photos.length) % photos.length), [index, onIndex, photos.length]);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    closeBtn.current?.focus();
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = '';
      prev?.focus();
    };
  }, []);

  useEffect(() => setLoaded(false), [index]);

  useEffect(() => {
    // Preload the neighbours so next and previous feel instant.
    [index + 1, index - 1].forEach((i) => {
      const p = photos[(i + photos.length) % photos.length];
      if (p) new Image().src = mediaUrl(p.url) ?? '';
    });
  }, [index, photos]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'Tab' && dialog.current) {
        const items = Array.from(dialog.current.querySelectorAll<HTMLElement>('button'));
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, onClose]);

  if (!photo) return null;
  return createPortal(
    <div
      ref={dialog}
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={`${title}: photograph ${index + 1} of ${photos.length}`}
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current === null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
        touch.current = null;
      }}
    >
      <div className="lightbox__bar">
        <p className="lightbox__count" aria-live="polite">{index + 1} / {photos.length}</p>
        <button ref={closeBtn} type="button" className="lightbox__btn" onClick={onClose} aria-label="Close">
          <X size={22} strokeWidth={1.6} aria-hidden="true" />
        </button>
      </div>
      <figure className="lightbox__figure" onClick={(e) => e.target === e.currentTarget && onClose()}>
        <img key={photo.id} src={mediaUrl(photo.url) ?? ''} alt={photo.caption ?? `${title}, photograph ${index + 1}`} data-loaded={loaded || undefined} onLoad={() => setLoaded(true)} />
        {photo.caption && <figcaption>{photo.caption}</figcaption>}
      </figure>
      {photos.length > 1 && (
        <>
          <button type="button" className="lightbox__btn lightbox__nav lightbox__nav--prev" onClick={() => go(-1)} aria-label="Previous photograph">
            <ChevronLeft size={28} strokeWidth={1.4} aria-hidden="true" />
          </button>
          <button type="button" className="lightbox__btn lightbox__nav lightbox__nav--next" onClick={() => go(1)} aria-label="Next photograph">
            <ChevronRight size={28} strokeWidth={1.4} aria-hidden="true" />
          </button>
        </>
      )}
    </div>,
    document.body,
  );
}
