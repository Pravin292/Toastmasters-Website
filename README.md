# Rathinam Toastmasters Digital Platform

A full-stack platform for running a Toastmasters club: meetings and roles, attendance, a points engine with
rankings and a monthly championship, achievements and certificates, notifications, analytics and AI meeting summaries.

| Part | Stack |
|---|---|
| `rathinam-backend` | Java 21, Spring Boot 3.4, Spring Security + JWT, Spring Data JPA, PostgreSQL, Flyway |
| `rathinam-frontend` | React 18, TypeScript, Vite 8, React Router 7, Recharts |
| `scripts/` | one-command local run, isolated database, demo data, live smoke test |

## Run it locally (one command)

Needs Java 21, Maven, Node 20+, and PostgreSQL 16 binaries (`brew install postgresql@16`). No Docker required.

```bash
scripts/dev.sh
```

It starts an isolated PostgreSQL on `127.0.0.1:5433` (your own databases are never touched), builds and starts the
API on the first free port from 8080, loads demo data, starts the web app on the first free port from 5173, and prints
the URL and the generated administrator login. Secrets are generated into `.local/dev.env` (gitignored).
Stop with Ctrl-C or `scripts/dev.sh stop`.

**Make yourself the administrator** (locally): `scripts/set-admin.py` asks for your email and a hidden password and turns the generated admin account into yours. Later, make other administrators under Officer Portal, Accounts and roles.

## Roles

| Role | Can do |
|---|---|
| `MEMBER` | see meetings, rankings, achievements, own certificates, own analytics and notifications; edit own name, phone, photo and bio |
| `OFFICER`, `PRESIDENT` | everything a member can, plus create members, schedule and run meetings, record attendance, assign roles, manage point rules, award points, issue certificates, AI summaries, see contact details |
| `ADMIN` | everything above, plus account administration (grant roles, disable accounts, reset passwords) and operational endpoints |

The full endpoint list with the exact rule for each is in [docs/API.md](docs/API.md).

## Security model

- **No secrets in the repository.** Every credential comes from the environment; `JWT_SECRET` must be 32+ bytes or the app refuses to start.
- **Authentication:** BCrypt passwords, signed JWTs (issuer-checked, 8 h by default). The role is read from the database on every request, so promotions, demotions and disabling an account take effect immediately.
- **Registration:** open by default, and a registrant is always a plain `MEMBER` who can never reach officer or admin features. To restrict it, set `APP_REGISTRATION_INVITE_CODE` (people must enter that code) or `APP_REGISTRATION_ENABLED=false` (closed). Registering claims a profile an officer already created.
- **Brute force:** per-address limit on sign-in, registration and password change (the socket address, never a client-supplied `X-Forwarded-For`); an account locks for 15 minutes after 5 failed sign-ins; identical error for unknown email and wrong password.
- **Authorization:** role rules on every write; members can only read their own certificates and analytics; other members' email and phone are hidden from members; a member cannot change their own status, join date or email; AI summaries are officers-only and rate-limited (they spend API quota).
- **Account safety:** nobody can change or disable their own account, and the club always keeps at least one enabled administrator.
- **Input:** Bean Validation on every request body; links must be `http(s)`; page sizes are capped; malformed ids return 400.
- **Errors:** consistent JSON for 401 and 403; unexpected errors never leak internals.
- **Headers/CORS:** CSP, frame-deny, referrer and permissions policies; exact-origin CORS without credentials (the API uses a bearer header, not cookies).
- **Dependencies:** `npm audit` is clean; CI fails on high-severity advisories.

Known limits, stated honestly: the lockout and rate-limit counters are in memory (per server instance, reset on restart);
the token lives in `localStorage`, which a successful XSS could read, so keep dependencies current; there is no email-based password
reset (an administrator resets a password in the Officer Portal).

## Configuration

See [.env.example](.env.example). The ones that matter in production: `SPRING_DATASOURCE_*`, `JWT_SECRET`,
`CORS_ALLOWED_ORIGINS`, `FORWARD_HEADERS_STRATEGY=framework` (only behind a trusted proxy), `APP_BOOTSTRAP_ADMIN_EMAIL` and
`APP_BOOTSTRAP_ADMIN_PASSWORD` (creates the first administrator once; remove them afterwards). Optional: `APP_REGISTRATION_INVITE_CODE`, `APP_REGISTRATION_ENABLED`.
The frontend needs `VITE_API_BASE_URL` at build time (it is public, never put a secret there).

**Website email.** Guest registrations and contact messages from the public website are saved, shown to officers in the
dashboard (More → Public Website), and emailed to `APP_NOTIFY_EMAIL` through any SMTP service (`MAIL_HOST`, `MAIL_PORT`,
`MAIL_USERNAME`, `MAIL_PASSWORD`, see `.env.example`). Each submission records its email status; failed sends are retried
(1 min, 5 min, 30 min, 2 h, 12 h) and can be resent from the dashboard. Without `MAIL_HOST` email is simply off.

## Tests

```bash
scripts/dev-db.sh start                                   # the test database (rathinam_test)
set -a; . .local/dev.env; set +a
(cd rathinam-backend && mvn test)                         # unit, controller/security and real-PostgreSQL integration tests
scripts/dev.sh                                            # in another terminal
python3 scripts/smoke-test.py                             # 49 live security and workflow checks against the running API
(cd rathinam-frontend && npx tsc --noEmit && npm run build)
(cd rathinam-frontend && FRONTEND_URL=http://localhost:5174 API_URL=http://127.0.0.1:8081/api/v1 PW_CHANNEL=chrome npx playwright test)
```

`mvn test` skips the database integration test when no database is reachable. CI runs the backend suite against a Postgres service
and the frontend type-check, build and audit.

## Deploying

The backend is a plain Spring Boot jar (`rathinam-backend/Dockerfile`, `docker-compose.yml` for Postgres + API) and the frontend is static files
(`npm run build`, host `dist/` anywhere). Set the environment variables above, then create the first administrator through the bootstrap variables.

On Vercel, each frontend is its own project (root directory `rathinam-frontend` or `public-website`); their `vercel.json`
sends every path to `index.html`, so direct links and refreshes such as `/meetings` work. Set `VITE_API_BASE_URL` on both,
`VITE_PUBLIC_SITE_URL` on the dashboard and `VITE_DASHBOARD_URL` on the website, and add both Vercel addresses to the
API's `CORS_ALLOWED_ORIGINS`. The API itself (Spring Boot) and PostgreSQL run elsewhere (Railway, Render, a VPS ...);
behind such a proxy set `FORWARD_HEADERS_STRATEGY=framework` so the per-visitor form limits see real addresses.

### Live deployment (free plans)

| Part | Where | Address |
|---|---|---|
| Public website | Vercel project `rathinam-toastmasters` | https://rathinam-toastmasters.vercel.app |
| Dashboard | Vercel project `rathinam-toastmasters-dashboard` | https://rathinam-toastmasters-dashboard.vercel.app |
| API | Render web service `rathinam-backend` (Docker, root `rathinam-backend`, Singapore, free) | https://rathinam-backend.onrender.com |
| Database | Neon project `rathinam-toastmasters` (PostgreSQL, Singapore, free) | set in Render's environment |

Render rebuilds the API on every push to `main` that changes `rathinam-backend/`. The Vercel projects are deployed with
`vercel deploy --prod` from each folder (not linked to GitHub). Limits of the free plans: the API sleeps after 15 minutes
without traffic and takes a few minutes to wake; it has no persistent disk, so uploaded photos are lost on a restart
(`APP_STORAGE_DIR=/tmp/uploads`); and Render's free plan blocks SMTP ports 25/465/587, so website emails stay PENDING
until a mail provider on another port (for example Brevo on 2525) is set in `MAIL_*`. Every submission is still stored
and shown under More → Public Website.

## Changing the database

Schema changes are Flyway migrations in `rathinam-backend/src/main/resources/db/migration` (`V19__...` next). Hibernate only validates the schema.

## Domain modules

Member, account/auth, meeting (with a scheduled → in progress → completed workflow), attendance, meeting roles, points engine
(rules, immutable events, idempotent awards, dynamic totals), rankings and monthly championship, achievements and certificates,
analytics, notifications, AI meeting summaries (Gemini; disabled when `GEMINI_API_KEY` is empty).
