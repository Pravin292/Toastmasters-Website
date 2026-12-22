import { EntryHero } from '../entry/EntryHero';
import { HomeMain } from '../home/HomeMain';
import { usePageMeta } from '../lib/seo';

/**
 * The homepage: the evening entrance, then the main page, which begins where the entrance's light fills the screen.
 * The whole public website is this one page: Home, About Us, Leadership Team, Meetings, Gallery, Join Our Club and
 * Contact. (The earlier Solar System film in src/intro/ is no longer shown.)
 */
export function HomePage() {
  usePageMeta(null);
  return (
    <>
      <EntryHero mainId="main" />
      <HomeMain id="main" />
    </>
  );
}
