import { SECTIONS } from '../../lib/site';
import { SectionLink } from '../../lib/sections';
import { useSetting, useSocialLinks } from '../../lib/settings';
import { CAMPUS } from '../../content/copy';

/** The footer on every page: who we are, where to go, where we are and, once verified, where to follow the club. */
export function Footer() {
  const email = useSetting('contact.email');
  const socials = useSocialLinks();
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer tone-dark">
      <div className="container site-footer__grid" data-cols={socials.length > 0 ? 4 : 3}>
        <div className="site-footer__col site-footer__intro">
          <p className="site-footer__head">About the club</p>
          <p className="site-footer__about">
            A Toastmasters International club at Rathinam Technical Campus, where students practise public speaking and leadership, one meeting at a time.
          </p>
        </div>

        <nav className="site-footer__col" aria-label="Footer">
          <p className="site-footer__head">Explore</p>
          <ul role="list">
            {SECTIONS.map((l) => (
              <li key={l.id}><SectionLink to={l.id}>{l.label}</SectionLink></li>
            ))}
          </ul>
        </nav>

        <div className="site-footer__col">
          <p className="site-footer__head">Visit</p>
          <address>
            {CAMPUS.lines.slice(1).map((l) => (
              <span key={l}>{l}<br /></span>
            ))}
          </address>
          {email && <p><a href={`mailto:${email}`}>{email}</a></p>}
        </div>

        {socials.length > 0 && (
          <div className="site-footer__col">
            <p className="site-footer__head">Follow</p>
            <ul role="list">
              {socials.map((s) => (
                <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a></li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <div className="container site-footer__base">
        <p>© {year} Rathinam Toastmasters Club. Toastmasters International and its emblem are trademarks of Toastmasters International.</p>
        <p className="site-footer__credits">The opening landscape is generated in the browser; it contains no photographs.</p>
      </div>
    </footer>
  );
}
