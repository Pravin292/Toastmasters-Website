# Asset register: Rathinam Toastmasters public website

Every external visual asset, where it came from and the terms it is used under. No AI-generated images, video or
footage are used anywhere. Checked 20 December 2026.

## Used in the introduction

| Asset | Type | Source | Licence / permission | Local path | Attribution |
|---|---|---|---|---|---|
| Earth, day (Blue Marble Next Generation, April, 5400×2700, resized to 4096×2048) | Satellite mosaic texture | NASA Earth Observatory, https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry | Public domain (NASA) | `public/assets/space/earth-day.jpg` | "NASA Earth Observatory" (courtesy credit) |
| Earth, night (Black Marble 2012, 3 km, resized to 2048×1024) | Satellite night-lights texture | NASA Earth Observatory, https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps | Public domain (NASA) | `public/assets/space/earth-night.jpg` | "NASA Earth Observatory" (courtesy credit) |
| Earth clouds | Texture | Solar System Scope, https://www.solarsystemscope.com/textures/ (based on NASA imagery) | CC BY 4.0 | `public/assets/space/earth-clouds.jpg` | Required: "Solar System Scope" |
| Sun, Mercury, Venus (atmosphere), Mars, Jupiter, Saturn, Saturn's rings, Uranus, Neptune, Moon | Planetary textures | Solar System Scope, https://www.solarsystemscope.com/textures/ (compiled from NASA mission data: MESSENGER, Magellan/Pioneer, Viking/MGS, Cassini, Voyager, LRO and others) | CC BY 4.0 | `public/assets/space/*.jpg`, `saturn-ring.png` | Required: "Solar System Scope" |
| Milky Way (8k, resized to 4096×2048) | All-sky star map texture | Solar System Scope (based on ESO/NASA sky surveys) | CC BY 4.0 | `public/assets/space/milky-way.jpg` | Required: "Solar System Scope" |
| India → campus zoom stack (zoom levels 5, 7, 9, 11, 13, 15) | Satellite imagery (Sentinel-2, 10 m resolution) | EOX IT Services, Sentinel-2 cloudless 2023, https://s2maps.eu (WMTS layer `s2cloudless-2023_3857`), downloaded once by `scripts/build-satellite.py` | **CC BY-NC-SA 4.0**: non-commercial use, attribution, share-alike. Suitable for a student club website; any commercial use needs a licence from EOX. | `public/assets/geo/level-*.webp`, `levels.json` | Required: "Sentinel-2 cloudless – https://s2maps.eu by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2023)" |
| Place coordinates (India, Tamil Nadu, Coimbatore, Eachanari, Rathinam Technical Campus) | Location data | OpenStreetMap via Nominatim; campus node 13249353722 (Rathinam Technical Campus, Rathinam College Road, Eachanari, Coimbatore 641021) | ODbL 1.0 | `src/intro/config/geo-route.json` | Required: "© OpenStreetMap contributors" |
| Toastmasters International emblem, Rathinam logo | Brand marks | Copied unchanged from `rathinam-frontend/public/assets/` (the club's own files) | Club / Toastmasters International brand use | `public/assets/brand/` | Use per Toastmasters brand guidelines. The emblem is shown unaltered (no recolouring, cropping or effects) in the centre of the intro's final frame |

All required attributions are shown on screen during the satellite descent and in the homepage footer ("Image credits").

## Still needed from Rathinam (with written permission)

The film currently ends on the verified satellite view of the campus. At 10 m per pixel, Sentinel-2 shows the campus
in its neighbourhood (buildings, grounds, roads) but not architectural detail. No openly licensed photographs of the
campus or the auditorium were found (Wikimedia Commons has none), and the auditorium is not mapped in
OpenStreetMap, so **no campus or auditorium interior has been fabricated or substituted**.

To complete the journey to the auditorium, please provide:

1. **Aerial footage or photographs of Rathinam Technical Campus** (drone video is ideal: 10–20 s, 1080p or 4K, descending
   towards the main buildings), from the Rathinam media office.
2. **Footage or photographs of the auditorium where the club meets**, exterior approach and interior (a 360° photo also
   works as a still).
3. **Written permission** to use them on the club website (who granted it and when).
4. Optional: **a recorded voice-over**, read by a club member. The device speech voice was removed (its quality was
   not good enough); the film currently has no narration.
5. Recommended: **a high-resolution or SVG Toastmasters International emblem** from the Toastmasters Brand Portal.
   The current file (337 × 295 px, from the dashboard) is slightly soft on high-density screens at its intro size.

Adding them needs no code changes: list the files in `src/intro/config/campusMedia.ts` and the timeline inserts them
between the satellite arrival and the welcome. Higher-resolution aerial imagery of the campus (sub-metre) is
available only from commercial providers (Maxar/Esri, Google, Mapbox), which need a licence or an API key.

## Sound

The space ambience in the Solar System sequence is synthesised live in the browser with the Web Audio API
(`src/intro/audio/ambience.ts`): sine oscillators and filtered noise. No recording, sample or AI-generated audio is
used, so there is nothing to license.

## Entrance (evening landscape)

The homepage entrance is generated in the browser (`src/entry/EveningScene.tsx`): GLSL shaders and canvas gradients.
It uses no photographs, 3D models or AI-generated images. Simplex noise: Ian McEwan, Ashima Arts (MIT licence).
Typefaces: Instrument Serif and Instrument Sans (SIL Open Font License), via @fontsource.

`public/og-image.jpg` (the image shown when a page is shared) is a frame of that generated entrance.

## Club photographs and profiles

The Gallery, meeting pages and Executive Council show only photographs uploaded by the club's officers through the
member platform. No stock or AI-generated images of people are used anywhere on the site.

## Placeholders

The Leadership Team shows a monogram placeholder for each office bearer until their photograph is published in the
member platform. The Gallery shows empty album frames until the first album is published. No stand-in photographs.

## Maps

At the club's request (December 2026) the website shows no maps or map links. The Sentinel-2 satellite files in
`public/assets/geo/` are no longer used by the website (they belong to the earlier, unused intro film in `src/intro/`).

## Pictures to supply

`public/assets/club/register-guest.jpg`: the picture beside "Register as a guest" (portrait, about 4:5). Until it
exists the page shows an "Image to be added" space.
