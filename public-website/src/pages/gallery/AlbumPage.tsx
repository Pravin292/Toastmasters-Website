import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Container } from '../../components/ui/Layout';
import { Pending } from '../../components/site/PageHero';
import { Photo } from '../../components/site/Photo';
import { Lightbox } from '../../components/site/Lightbox';
import { useApi } from '../../lib/useApi';
import { usePageMeta } from '../../lib/seo';
import { formatDate, paragraphs } from '../../lib/format';
import { categoryLabel, mediaUrl, type PublicAlbumDetail } from '../../lib/api';
import { NotFoundPage } from '../NotFoundPage';
import '../../sections/gallery.css';

export function AlbumPage() {
  const { slug = '' } = useParams();
  const state = useApi<PublicAlbumDetail>(`/public/albums/${encodeURIComponent(slug)}`);
  const d = state.status === 'ready' ? state.data : null;
  const [open, setOpen] = useState<number | null>(null);
  usePageMeta(d ? d.album.title : 'Album', d ? `${d.album.title}: photographs from Rathinam Toastmasters Club, ${formatDate(d.album.date)}.` : undefined, d?.album.coverUrl ? mediaUrl(d.album.coverUrl) : null);

  if (state.status === 'error' && state.error.status === 404) return <NotFoundPage what="album" />;
  return (
    <main id="main" className="album-page" tabIndex={-1}>
      <Container>
        <Link to={{ pathname: '/', hash: '#gallery' }} className="back-link"><ArrowLeft size={16} aria-hidden="true" /> Gallery</Link>
        {state.status === 'loading' && <div className="skeleton" style={{ height: '18rem', marginTop: '2rem' }} aria-busy="true" />}
        {state.status === 'error' && <Pending title="This album could not be loaded.">{state.error.message}</Pending>}
        {d && (
          <>
            <header className="album-page__head">
              <p className="album-page__meta">{categoryLabel(d.album.category)}, {formatDate(d.album.date)}</p>
              <h1 className="album-page__title">{d.album.title}</h1>
              {d.album.description && <div className="album-page__text">{paragraphs(d.album.description).map((p) => <p key={p}>{p}</p>)}</div>}
              <p className="album-page__count">
                {d.photos.length === 1 ? '1 photograph' : `${d.photos.length} photographs`}
                {d.album.meetingSlug && <> from <Link to={`/meetings/${d.album.meetingSlug}`}>the meeting</Link></>}
              </p>
            </header>
            <ul className="mosaic" role="list">
              {d.photos.map((p, i) => (
                <li key={p.id} className="mosaic__item">
                  <button type="button" className="mosaic__btn" onClick={() => setOpen(i)} aria-label={`View photograph ${i + 1} of ${d.photos.length}${p.caption ? `: ${p.caption}` : ''}`}>
                    <Photo src={p.url} alt="" ratio={i % 5 === 0 ? '4 / 5' : '3 / 2'} eager={i < 4} />
                  </button>
                  {p.caption && <p className="mosaic__caption">{p.caption}</p>}
                </li>
              ))}
            </ul>
            {open !== null && <Lightbox photos={d.photos} index={open} title={d.album.title} onClose={() => setOpen(null)} onIndex={setOpen} />}
          </>
        )}
      </Container>
    </main>
  );
}
