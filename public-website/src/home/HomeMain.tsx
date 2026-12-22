import { Link } from 'react-router-dom';
import { Container } from '../components/ui/Layout';
import { Reveal } from '../components/site/Reveal';
import { Photo } from '../components/site/Photo';
import { useApi } from '../lib/useApi';
import { useSetting } from '../lib/settings';
import { SectionLink } from '../lib/sections';
import { formatDate } from '../lib/format';
import type { LatestPhoto, PublicStats } from '../lib/api';
import { COPY, OFFICIAL } from '../content/copy';
import { AboutSection } from '../sections/AboutSection';
import { LeadershipSection } from '../sections/LeadershipSection';
import { MeetingsSection } from '../sections/MeetingsSection';
import { GallerySection } from '../sections/GallerySection';
import { JoinSection } from '../sections/JoinSection';
import { ContactSection } from '../sections/ContactSection';
import './home.css';

/**
 * The whole public website, one section after another (it begins in the light the entrance ends in):
 * Home, About Us, Leadership Team, Meetings, Gallery, Join Our Club, then Contact (merged with the closing
 * "Your Voice Has a Place Here" band, on its evening background) and the footer.
 */
export function HomeMain({ id }: { id: string }) {
  return (
    <main id={id} className="home" tabIndex={-1}>
      <HomeSection />
      <AboutSection />
      <LeadershipSection />
      <MeetingsSection />
      <GallerySection />
      <JoinSection />
      <ContactSection />
    </main>
  );
}

/** Home: the headline, the two first steps, and the club's key facts. */
function HomeSection() {
  const heading = useSetting('home.hero_heading') ?? COPY.home.heading;
  const text = useSetting('home.hero_text') ?? COPY.home.text;
  const photos = useApi<LatestPhoto[]>('/public/photos/latest?limit=1');
  const latest = photos.status === 'ready' ? photos.data[0] : undefined;
  return (
    <section id="home" className="page-section home-hero" aria-labelledby="home-hero-title">
      <Container className="home-hero__grid" data-single={latest ? undefined : ''}>
        <div className="home-hero__copy">
          <h2 id="home-hero-title" className="home-hero__title">{heading}</h2>
          <p className="home-hero__text">{text}</p>
          <div className="home-hero__actions">
            <SectionLink to="about" className="btn btn--lg">Explore Our Club</SectionLink>
            <SectionLink to="join" className="btn btn--secondary btn--lg">Become a Guest</SectionLink>
          </div>
        </div>
        {latest && (
          <div className="home-hero__visual">
            <Link to={`/gallery/${latest.albumSlug}`} className="home-hero__photo">
              <Photo src={latest.url} alt={latest.caption ?? latest.albumTitle} ratio="4 / 5" eager />
              <span className="home-hero__photo-caption">{latest.albumTitle}</span>
            </Link>
          </div>
        )}
      </Container>
      <Highlights />
    </section>
  );
}

/** The club's key facts (the meeting times are in Meetings). Numbers from the records appear only when the club switches statistics on. */
function Highlights() {
  const stats = useApi<PublicStats | null>('/public/stats');
  const charter = useSetting('club.charter_date') ?? OFFICIAL.charterDate;
  const number = useSetting('club.number') ?? OFFICIAL.clubNumber;
  const s = stats.status === 'ready' ? stats.data : null;
  const items = [
    { big: `Chartered ${formatDate(charter)}`, small: 'A club of Toastmasters International.' },
    { big: `Club number ${number}`, small: 'Registered with Toastmasters International.' },
    { big: OFFICIAL.institution, small: 'Coimbatore, Tamil Nadu.' },
    ...(s ? [{ big: `${s.activeMembers} active members`, small: `${s.meetingsHeld} meetings held so far.` }] : []),
  ];
  return (
    <div className="highlights" aria-label="Club facts">
      <Container>
        <Reveal as="ul" className="highlights__list">
          {items.map((i) => (
            <li key={i.big} className="highlights__item">
              <span className="highlights__big">{i.big}</span>
              <span className="highlights__small">{i.small}</span>
            </li>
          ))}
        </Reveal>
      </Container>
    </div>
  );
}
