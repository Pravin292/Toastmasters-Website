import { useEffect, useState } from 'react';
import { Camera } from 'lucide-react';
import { Container } from '../components/ui/Layout';
import { Button } from '../components/ui/Button';
import { Reveal } from '../components/site/Reveal';
import { Photo } from '../components/site/Photo';
import { Lightbox } from '../components/site/Lightbox';
import { api, ApiError, ALBUM_CATEGORIES, categoryLabel, type AlbumCategory, type Page, type PublicAlbum, type PublicAlbumDetail } from '../lib/api';
import { formatDate } from '../lib/format';
import { useAutoAdvance } from '../lib/useAutoAdvance';
import { type LatestPhoto } from '../lib/api';
import { SectionIntro } from './SectionIntro';
import './gallery.css';

const PAGE_SIZE = 6;

/**
 * The gallery: albums the club has published, by category, each opening in the full-screen viewer on this page.
 * Until the first album is published it shows the album layout with placeholders (no stand-in photographs).
 */
export function GallerySection() {
  const [category, setCategory] = useState<AlbumCategory | null>(null);
  const [albums, setAlbums] = useState<PublicAlbum[]>([]);
  const [page, setPage] = useState(0);
  const [last, setLast] = useState(true);
  const [status, setStatus] = useState<'loading' | 'ready' | 'more' | 'error'>('loading');
  const [error, setError] = useState('');
  const [ever, setEver] = useState<boolean | null>(null);
  const [viewer, setViewer] = useState<{ detail: PublicAlbumDetail; index: number } | null>(null);
  const [opening, setOpening] = useState<string | null>(null);
  const base = `/public/albums?size=${PAGE_SIZE}${category ? `&category=${category}` : ''}`;

  useEffect(() => {
    const ctrl = new AbortController();
    setStatus('loading');
    api.get<Page<PublicAlbum>>(`${base}&page=0`, ctrl.signal)
      .then((p) => {
        setAlbums(p.items); setPage(0); setLast(p.last); setStatus('ready');
        if (!category) setEver(p.total > 0);
      })
      .catch((e) => { if (!ctrl.signal.aborted) { setError(e instanceof ApiError ? e.message : 'Something went wrong.'); setStatus('error'); } });
    return () => ctrl.abort();
  }, [base, category]);

  const more = () => {
    setStatus('more');
    api.get<Page<PublicAlbum>>(`${base}&page=${page + 1}`)
      .then((p) => { setAlbums((a) => [...a, ...p.items]); setPage(p.page); setLast(p.last); setStatus('ready'); })
      .catch((e) => { setError(e instanceof ApiError ? e.message : 'Something went wrong.'); setStatus('error'); });
  };

  const openSlug = (slug: string) => open({ slug } as PublicAlbum);
  const open = async (a: PublicAlbum) => {
    setOpening(a.slug);
    try {
      const detail = await api.get<PublicAlbumDetail>(`/public/albums/${encodeURIComponent(a.slug)}`);
      if (detail.photos.length) setViewer({ detail, index: 0 });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'The album could not be opened.');
    } finally {
      setOpening(null);
    }
  };

  return (
    <section id="gallery" className="page-section gallery-section" aria-labelledby="gallery-title">
      <Container>
        <SectionIntro
          id="gallery-title"
          name="Gallery"
          title="Moments that define our journey."
          lead={<p>Every speech, every achievement and every gathering becomes a part of our story.</p>}
        />

        <Reveal>
          <Slideshow onOpen={(slug) => { const a = albums.find((x) => x.slug === slug); if (a) open(a); else openSlug(slug); }} />
        </Reveal>

        {ever && (
          <>
            <h3 className="gallery-albums-title">Albums</h3>
            <nav className="gallery-tabs" aria-label="Album categories">
              <button type="button" className="gallery-tabs__btn" aria-pressed={!category} onClick={() => setCategory(null)}>All albums</button>
              {ALBUM_CATEGORIES.map((c) => (
                <button key={c.id} type="button" className="gallery-tabs__btn" aria-pressed={category === c.id} onClick={() => setCategory(c.id)}>{c.label}</button>
              ))}
            </nav>
            {status === 'error' && <p className="form__status" data-kind="error">{error}</p>}
            {(status === 'ready' || status === 'more') && albums.length === 0 && <p className="gallery-note">No albums in this category yet.</p>}
            {albums.length > 0 && (
              <ul className="albums">
                {albums.map((a) => (
                  <li key={a.slug} className="album">
                    <button type="button" className="album__link album__open" onClick={() => open(a)} aria-label={`Open the album ${a.title}, ${a.photoCount} photographs`} disabled={opening === a.slug}>
                      <Photo src={a.coverUrl} alt="" ratio="4 / 3" />
                      <span className="album__meta">{categoryLabel(a.category)}, {formatDate(a.date)}</span>
                      <span className="album__title">{opening === a.slug ? 'Opening…' : a.title}</span>
                      <span className="album__count">{a.photoCount === 1 ? '1 photograph' : `${a.photoCount} photographs`}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {!last && (status === 'ready' || status === 'more') && (
              <div className="archive-more"><Button variant="secondary" onClick={more} disabled={status === 'more'}>{status === 'more' ? 'Loading…' : 'Load more albums'}</Button></div>
            )}
          </>
        )}
      </Container>
      {viewer && (
        <Lightbox
          photos={viewer.detail.photos}
          index={viewer.index}
          title={viewer.detail.album.title}
          onClose={() => setViewer(null)}
          onIndex={(i) => setViewer((v) => (v ? { ...v, index: i } : v))}
        />
      )}
    </section>
  );
}

const SLIDE_MS = 5000;

/** Up to four photographs from each of the three newest published albums (so even one album gives a slideshow). */
function useSlidePhotos(): LatestPhoto[] {
  const [photos, setPhotos] = useState<LatestPhoto[]>([]);
  useEffect(() => {
    const ctrl = new AbortController();
    api.get<Page<PublicAlbum>>('/public/albums?size=3&page=0', ctrl.signal)
      .then((p) => Promise.all(p.items.map((a) => api.get<PublicAlbumDetail>(`/public/albums/${encodeURIComponent(a.slug)}`, ctrl.signal))))
      .then((details) => setPhotos(details.flatMap((d) => d.photos.slice(0, 4).map((ph) => ({ ...ph, albumSlug: d.album.slug, albumTitle: d.album.title })))))
      .catch(() => undefined);
    return () => ctrl.abort();
  }, []);
  return photos;
}

/**
 * One photograph at a time, every 5 seconds: each new photograph cross-fades in while slowly drawing back (a Ken Burns
 * zoom), and its caption slides in from the side. Until the club publishes photographs it shows the album frames
 * that are waiting for them.
 */
function Slideshow({ onOpen }: { onOpen: (albumSlug: string) => void }) {
  const photos = useSlidePhotos();
  const slides = photos.length
    ? photos.map((p) => ({ key: p.id, url: p.url, title: p.albumTitle, note: p.caption ?? 'Open the album', slug: p.albumSlug as string | null }))
    : ALBUM_CATEGORIES.map((c) => ({ key: c.id, url: null as string | null, title: c.label, note: 'Photographs coming soon', slug: null as string | null }));
  const auto = useAutoAdvance(slides.length, SLIDE_MS);
  const current = slides[auto.index];
  return (
    <div className="slideshow" {...auto.bind} role="group" aria-roledescription="slideshow" aria-label="Gallery highlights">
      <div className="slideshow__frame">
        {slides.map((sl, i) => (
          <div key={sl.key} className="slideshow__slide" data-active={i === auto.index || undefined} aria-hidden={i !== auto.index}>
            <div key={i === auto.index ? `on${auto.tick}` : 'off'} className="slideshow__media">
              {sl.url ? (
                <Photo src={sl.url} alt={sl.title} ratio="16 / 9" eager={i === 0} />
              ) : (
                <span className="slideshow__placeholder"><Camera size={34} strokeWidth={1.2} aria-hidden="true" /></span>
              )}
            </div>
          </div>
        ))}
        {current && (
          <div key={`c${auto.tick}`} className="slideshow__caption">
            <p className="slideshow__title">{current.title}</p>
            <p className="slideshow__note">{current.note}</p>
            {current.slug && <button type="button" className="slideshow__open" onClick={() => onOpen(current.slug!)}>View album</button>}
          </div>
        )}
      </div>
      <span className="slideshow__dots" aria-hidden="true">
        {slides.map((sl, i) => <span key={sl.key} data-on={i === auto.index || undefined} />)}
      </span>
      {!photos.length && <p className="gallery-note">Albums from club meetings and events will appear here as the club publishes them.</p>}
    </div>
  );
}
