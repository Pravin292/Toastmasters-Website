import React, { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, Pencil, Star, Trash2, X } from 'lucide-react';
import { assetUrl } from '../../api/client';
import { GalleryImage } from '../../types';

interface LightboxProps {
  images: GalleryImage[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
  canEdit?: boolean;
  onEdit?: (img: GalleryImage) => void;
  onDelete?: (img: GalleryImage) => void;
  onMakeCover?: (img: GalleryImage) => void;
}

const fmt = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });

/** A full-screen viewer: arrow keys move between photographs, Escape closes. */
export const Lightbox: React.FC<LightboxProps> = ({ images, index, onIndex, onClose, canEdit, onEdit, onDelete, onMakeCover }) => {
  const img = images[index];
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight' && index < images.length - 1) onIndex(index + 1);
      else if (e.key === 'ArrowLeft' && index > 0) onIndex(index - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, images.length, onClose, onIndex]);

  if (!img) return null;
  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label="Photograph viewer" onClick={onClose}>
      <button ref={closeRef} type="button" className="lightbox-close" aria-label="Close viewer" onClick={onClose}>
        <X size={22} />
      </button>
      {index > 0 && (
        <button type="button" className="lightbox-nav prev" aria-label="Previous photograph" onClick={(e) => { e.stopPropagation(); onIndex(index - 1); }}>
          <ChevronLeft size={28} />
        </button>
      )}
      {index < images.length - 1 && (
        <button type="button" className="lightbox-nav next" aria-label="Next photograph" onClick={(e) => { e.stopPropagation(); onIndex(index + 1); }}>
          <ChevronRight size={28} />
        </button>
      )}
      <figure className="lightbox-figure" onClick={(e) => e.stopPropagation()}>
        <img src={assetUrl(img.url)} alt={img.caption || img.eventName || 'Club photograph'} />
        <figcaption>
          <div>
            {img.caption && <strong>{img.caption}</strong>}
            {img.description && <p>{img.description}</p>}
            <span className="lightbox-meta">
              {[img.meetingTitle || img.eventName, fmt(img.takenOn)].filter(Boolean).join(' · ')}
            </span>
          </div>
          {canEdit && (
            <div className="lightbox-actions">
              {onMakeCover && img.meetingId && (
                <button type="button" onClick={() => onMakeCover(img)}>
                  <Star size={15} /> Use as cover
                </button>
              )}
              {onEdit && (
                <button type="button" onClick={() => onEdit(img)}>
                  <Pencil size={15} /> Edit
                </button>
              )}
              {onDelete && (
                <button type="button" className="danger" onClick={() => onDelete(img)}>
                  <Trash2 size={15} /> Delete
                </button>
              )}
            </div>
          )}
        </figcaption>
      </figure>
    </div>
  );
};
