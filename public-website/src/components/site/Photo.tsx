import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { mediaUrl } from '../../lib/api';

/** A photograph from the API: lazy-loaded, fades in when ready, and keeps its frame while loading (no layout shift). */
export function Photo({ src, alt, ratio = '3 / 2', className, eager }: { src: string | null; alt: string; ratio?: string; className?: string; eager?: boolean }) {
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const url = src?.startsWith('/gallery') || src?.startsWith('/public') ? mediaUrl(src) : src;
  return (
    <span className={['photo', className].filter(Boolean).join(' ')} style={{ aspectRatio: ratio }} data-state={url ? state : 'failed'}>
      {url && state !== 'failed' && (
        <img src={url} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onLoad={() => setState('ready')} onError={() => setState('failed')} />
      )}
      {(!url || state === 'failed') && (
        <span className="photo__missing" aria-hidden="true">
          <ImageOff size={20} strokeWidth={1.4} />
        </span>
      )}
    </span>
  );
}
