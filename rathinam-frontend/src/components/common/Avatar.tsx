import React from 'react';
import { assetUrl } from '../../api/client';

interface AvatarProps {
  name: string;
  url?: string | null;
  className?: string;
}

/** A member's photograph, or their initial on a coloured disc when they have not added one. */
export const Avatar: React.FC<AvatarProps> = ({ name, url, className = '' }) => {
  const initial = (name.trim().charAt(0) || '?').toUpperCase();
  return url ? (
    <img className={`avatar-img ${className}`} src={url.startsWith('/') ? assetUrl(url) : url} alt="" loading="lazy" decoding="async" />
  ) : (
    <span className={`avatar-initial ${className}`} aria-hidden="true">
      {initial}
    </span>
  );
};
