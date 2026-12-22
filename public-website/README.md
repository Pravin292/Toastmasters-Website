# Rathinam Toastmasters Club: public website

The public website of Rathinam Toastmasters Club (Rathinam Technical Campus, Eachanari, Coimbatore). It is its own
application, next to the member platform (`../rathinam-frontend`) and the API (`../rathinam-backend`), and reads the
club's published content from that same API.

## Run it locally

```bash
scripts/dev.sh                       # from the project root: database, API (8081) and member dashboard (5174)
cd public-website && npm install     # first time only
npm run dev                          # the public website: http://127.0.0.1:5180
```

The website forwards `/api` to the API on `http://127.0.0.1:8081`. If `dev.sh` picked another port, start it with
`API_PROXY_TARGET=http://127.0.0.1:<port> npm run dev`.

Production build: `npm run build`, then `npm run preview` (http://127.0.0.1:4180).

## The page

The public website is one continuous page (`src/pages/HomePage.tsx` → `src/home/HomeMain.tsx`), in this order, each
section with an id the navigation scrolls to:

| Section | Id | Component | Content comes from |
| --- | --- | --- | --- |
| Home | `#home` | `HomeMain.tsx` | Evening entrance, headline, official facts (charter date, club number, institution) |
| About Us | `#about` | `sections/AboutSection.tsx` | The club's own text, and the skills showcase: one skill at a time, every 3.5 s (`SkillsShowcase.tsx`) |
| Leadership Team | `#leadership` | `sections/LeadershipSection.tsx` | One office bearer every 5.5 s: role, name, what the officer does and its duties on the left (`OFFICER_ROLES` in `copy.ts`, from the Club Constitution, Article VII), photograph on the right; dots underneath jump to any officer and the rotation carries on; published council, or the seven in `copy.ts` |
| Meetings | `#meetings` | `sections/MeetingsSection.tsx` | The meeting schedule (only here), next published meeting, published meetings with filters and search |
| Gallery | `#gallery` | `sections/GallerySection.tsx` | Slideshow, one photo every 5 s (cross-fade with a slow zoom); published albums open in the viewer |
| Join Our Club | `#join` | `sections/JoinSection.tsx` | Guest registration form (stored by the API), an image space (`public/assets/club/register-guest.jpg`), steps, FAQ |
| Contact | `#contact` | `sections/ContactSection.tsx` | Merged with the "Your Voice Has a Place Here" band (same background): Find us, verified email/phone/social links, and the contact form (no maps) |

Contact sits on the closing band's evening background (its look is fixed: do not restyle `.closing`), then the footer.
Only the section headings are centred (with a short entrance as they come into view, `sections/SectionIntro.tsx`); the content under them keeps its own left-aligned layout. The
navigation's one button, **Join Our Next Meeting**, opens the club dashboard (`rathinam-frontend`) at
`VITE_DASHBOARD_URL`, in the same tab. The public site has
no member sign-in links; `/login` still exists for anyone who has the address.

Other addresses: `/meetings/:slug` (a meeting), `/gallery/:slug` (an album, for sharing), `/login` (member login, not linked).
The earlier page addresses (`/about`, `/executive-council`, `/meetings`, `/gallery`, `/join-us`, `/contact`, and older
`/council`, `/committee`, `/join`) lead to their section on the page.

The three moving parts each have their own motion and run on their own (only the leadership dots let a visitor choose) (`src/lib/useAutoAdvance.tsx`).
For visitors who ask for reduced motion they still change, but without any sliding or zooming.

Official facts supplied by the club (charter date 27 March 2026, club number 28679922, the address, the meeting schedule
and the leadership team) are in `src/content/copy.ts` (`OFFICIAL`, `LEADERSHIP`, `CAMPUS`). Officers can override the
contact and schedule details from the platform's Settings.

## How officers update the website

Everything is managed in the member platform: sign in as an officer, President or admin, open **More → Public
Website** (`/website`):

- **Guest registrations / Messages**: read, search, filter by date and status, mark as contacted or resolved, add
  internal notes, export CSV. New ones also arrive as dashboard notifications.
- **Meetings**: meetings are created in the platform's Meetings screen; here you publish them and add highlights,
  announcements and special guests. The online meeting link is never shown publicly.
- **Albums**: albums are created and photographs uploaded in Archives; here you choose the category, link the album to
  its meeting, put the photographs in order and publish.
- **Executive Council**: add a term, its office bearers (photo, biography, message, LinkedIn) and the President's
  message. Making a new term current moves the previous council into the public archive.
- **Settings**: club email and phone, social links, meeting day/time/venue/frequency, charter date, club number,
  eligibility, fees, page copy and FAQ. A value appears publicly only when it is ticked **Verified**.

Nothing is public until an officer publishes it, so demo or draft records never appear by accident.

## Content rules

The website never invents club facts. Names, dates, contact details, social links, fees, statistics and history appear
only when an officer has entered and verified them; until then the pages say the detail is being confirmed. General
descriptions of how Toastmasters works, and the draft mission, vision and copy from the club's brief, are in
`src/content/copy.ts` and can be replaced from Settings. Club statistics stay hidden until the **Show club
statistics** setting is switched on.

## Structure

| What | Where |
| --- | --- |
| The one page and its sections | `src/home/HomeMain.tsx`, `src/sections/` |
| Meeting, album and login pages | `src/pages/` |
| Evening entrance (Three.js, generated in the browser) | `src/entry/` |
| Shared components (hero, photo, lightbox, form fields, footer) | `src/components/site/` |
| API client, settings, page metadata, formatting | `src/lib/` |
| Draft copy and the campus address | `src/content/copy.ts` |
| Styles: tokens, base, shared patterns | `src/styles/` (each page has its own CSS next to it) |
| The earlier Solar System film (kept, not shown) | `src/intro/` |

The API side is `rathinam-backend/src/main/java/com/rathinam/toastmasters/modules/site/` (public endpoints under
`/api/v1/public/**`, officer endpoints under `/api/v1/site/admin/**`) and migration `V17__public_website.sql`. The
officer screens are `rathinam-frontend/src/pages/WebsiteAdminPage.tsx` and `src/components/website/`.

## Deploying

1. Build with `VITE_API_BASE_URL` set to the API (for example `https://api.example.org/api/v1`) and
   `VITE_DASHBOARD_URL` set to the member platform's address.
2. Either serve the API under the same domain as the website (a reverse proxy for `/api`), or add the website's
   domain to the API's `CORS_ALLOWED_ORIGINS`. Without one of these, reading pages works but the two forms are
   refused by the API.
3. Serve `dist/` with every unknown path falling back to `index.html` (the site uses clean URLs).
4. Set the live domain in `public/robots.txt`, and after each build run
   `SITE_URL=https://your-domain API_URL=https://api.example.org/api/v1 npm run sitemap` to write `dist/sitemap.xml`
   with every published meeting and album.
5. In the member platform, set `VITE_PUBLIC_SITE_URL` so the Website screens link to the live site.

Back up the API's uploads folder (`APP_STORAGE_DIR`) together with the database: photographs live there.

## Checks

```bash
npm run build                 # type-check and production build
npm run verify                # the entrance: preloader, letters, frame rate, phone, reduced motion, no WebGL
npm run verify:pages          # the one page: sections, navigation, old addresses, forms, closing band (dev server running)
node scripts/verify-pages.mjs test-results/verify 1440 900 --fixtures   # the same with fixture content (viewer, detail pages)
npm run verify:admin          # the dashboard's Website screens as a mocked officer (dashboard running on 5174)
MAIL_SINK_DIR=<folder> node scripts/verify-integration.mjs   # website → API → database → email, and Join Our Next Meeting
                              # (API started with MAIL_HOST pointing at a local SMTP sink that writes into <folder>)
```

The API's own tests (including `PublicWebsiteIntegrationTest`) run with `mvn test` in `rathinam-backend`.

## Credits and licences

See `ASSETS.md`. The entrance is generated in the browser and contains no photographs; typefaces are Instrument Serif
and Instrument Sans (SIL OFL). The site shows no maps.
