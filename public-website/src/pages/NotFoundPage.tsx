import { Container } from '../components/ui/Layout';
import { Button } from '../components/ui/Button';
import { usePageMeta } from '../lib/seo';

/** A missing page, meeting or album: say so plainly and offer the way back. */
export function NotFoundPage({ what = 'page' }: { what?: 'page' | 'meeting' | 'album' }) {
  usePageMeta('Not found');
  const back = what === 'meeting' ? { to: '/#meetings', label: 'See all meetings' } : what === 'album' ? { to: '/#gallery', label: 'Open the gallery' } : { to: '/', label: 'Go to the homepage' };
  return (
    <main id="main" className="not-found" tabIndex={-1}>
      <Container narrow>
        <p className="page-hero__name">Not found</p>
        <h1 className="page-hero__title">This {what} isn’t here.</h1>
        <p className="page-hero__text">It may have moved, or it is no longer published. Check the address, or go back.</p>
        <div className="page-hero__actions"><Button to={back.to}>{back.label}</Button></div>
      </Container>
    </main>
  );
}
