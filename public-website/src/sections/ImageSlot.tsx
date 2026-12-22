import { useState } from 'react';
import { ImageIcon } from 'lucide-react';

/**
 * A reserved space for a picture the club will supply. Drop the file at the given public path (for example
 * public/assets/club/register-guest.jpg) and it appears; until then a clean placeholder holds the space.
 */
export function ImageSlot({ src, alt, ratio = '4 / 3', className }: { src: string; alt: string; ratio?: string; className?: string }) {
  const [state, setState] = useState<'loading' | 'ready' | 'missing'>('loading');
  return (
    <figure className={['image-slot', className].filter(Boolean).join(' ')} style={{ aspectRatio: ratio }} data-state={state}>
      {state !== 'missing' && <img src={src} alt={alt} loading="lazy" decoding="async" onLoad={() => setState('ready')} onError={() => setState('missing')} />}
      {state === 'missing' && (
        <span className="image-slot__empty" aria-hidden="true">
          <ImageIcon size={28} strokeWidth={1.3} />
          <span>Image to be added</span>
        </span>
      )}
    </figure>
  );
}
