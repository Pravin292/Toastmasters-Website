import React from 'react';
import { assetUrl } from '../../api/client';
import { GalleryImage } from '../../types';

interface PhotoGridProps {
  images: GalleryImage[];
  onOpen: (index: number) => void;
}

/** A responsive wall of photographs. Images load lazily, so a large collection stays light. */
export const PhotoGrid: React.FC<PhotoGridProps> = ({ images, onOpen }) => (
  <ul className="photo-grid">
    {images.map((img, i) => (
      <li key={img.id}>
        <button type="button" className="photo-tile" onClick={() => onOpen(i)} aria-label={`Open photograph${img.caption ? `: ${img.caption}` : ''}`}>
          <img src={assetUrl(img.url)} alt={img.caption || img.eventName || 'Club photograph'} loading="lazy" decoding="async" />
          {(img.caption || img.meetingTitle) && <span className="photo-tile-label">{img.caption || img.meetingTitle}</span>}
        </button>
      </li>
    ))}
  </ul>
);
