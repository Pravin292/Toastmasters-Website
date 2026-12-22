/**
 * Clicks through the dashboard's Website screens (rathinam-frontend, /website) as a mocked officer and prints every
 * request they send. Nothing reaches the real API. Needs the dashboard running on http://localhost:5174.
 *   node scripts/verify-admin-ui.mjs [outDir]
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const out = process.argv[2] || 'test-results/verify';
mkdirSync(out, { recursive: true });
const ok = (data) => ({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data, message: 'ok' }) });
const sent = [];
const results = [], problems = [];
const terms = [{ id: 't1', label: '2026–27', startsOn: '2026-07-01', endsOn: '2027-06-30', current: true, presidentMessage: null, presidentMessagePublished: false,
  members: [{ id: 'm1', termId: 't1', position: 'PRESIDENT', positionTitle: 'President', fullName: 'Fixture President', bio: null, message: null, linkedinUrl: null, photoUrl: null, published: false, sortOrder: 0 }] }];
const fixtures = {
  '/auth/me': { token: 'x', email: 'officer@example.org', role: 'OFFICER', memberId: 'me', firstName: 'Fixture', lastName: 'Officer', displayName: 'Fixture Officer' },
  '/site/admin/overview': { publishedMeetings: 1, upcomingMeetings: 1, albums: 1, publishedAlbums: 0, photos: 3, currentTerm: '2026–27', councilPublished: 0, guestPending: 1, guestTotal: 1, contactPending: 1, contactTotal: 1, settingsAwaitingVerification: 22 },
  '/site/admin/meetings': { items: [{ id: 'mt1', number: 41, startsAt: '2026-12-26T10:30:00Z', theme: 'Fixture theme', type: 'REGULAR', status: 'SCHEDULED', venue: 'Hall', published: false, slug: null, highlights: null, announcements: null, specialGuests: null, albumId: null, albumTitle: null }], page: 0, size: 50, total: 1, last: true },
  '/site/admin/albums': [{ id: 'a1', title: 'Fixture album', date: '2026-12-18', category: 'MEETING', published: false, slug: null, meetingId: null, meetingNumber: null, photoCount: 2, coverUrl: null }],
  '/site/admin/albums/a1/images': [{ id: 'i1', url: '/gallery/images/i1/file', caption: 'First' }, { id: 'i2', url: '/gallery/images/i2/file', caption: 'Second' }],
  '/site/admin/terms': terms,
  '/site/admin/guest-registrations': { items: [{ id: 'g1', fullName: 'Fixture Guest', email: 'guest@example.org', phone: '+91 90000 00000', department: 'CSE', yearOfStudy: 'Second year', preferredDate: null, interest: 'Speaking', status: 'PENDING', internalNotes: null, createdAt: '2026-12-21T08:00:00', delivery: { status: 'FAILED', attempts: 6, lastError: 'MailConnectException: Couldn\'t connect to host (fixture)', sentAt: null, nextAttemptAt: null } }], page: 0, size: 25, total: 1, last: true },
  '/site/admin/contact-enquiries': { items: [{ id: 'c1', fullName: 'Fixture Writer', email: 'w@example.org', subject: 'COLLABORATION', message: 'Hello there, fixture message.', status: 'PENDING', internalNotes: null, createdAt: '2026-12-21T08:00:00', delivery: { status: 'SENT', attempts: 1, lastError: null, sentAt: '2026-12-21T08:00:05', nextAttemptAt: null } }], page: 0, size: 25, total: 1, last: true },
  '/site/admin/email-settings': { configured: true, recipient: 'club.inbox@example.org' },
  '/site/admin/settings': [
    { key: 'contact.email', label: 'Official club email', group: 'Contact', kind: 'EMAIL', help: 'Shown on Contact.', value: null, verified: false, updatedAt: null, updatedBy: null },
    { key: 'faq', label: 'Frequently asked questions', group: 'Page copy', kind: 'FAQ', help: 'Questions.', value: null, verified: false, updatedAt: null, updatedBy: null },
  ],
};
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1360, height: 900 } });
await ctx.addInitScript(() => { localStorage.setItem('auth_token', 'fixture-token'); sessionStorage.setItem('tm-skip-welcome', '1'); });
await ctx.route('**/api/v1/**', async (r) => {
  const req = r.request();
  const path = new URL(req.url()).pathname.replace(/^.*\/api\/v1/, '');
  if (req.method() !== 'GET') {
    sent.push(`${req.method()} ${path} ${req.postData()?.slice(0, 160) ?? ''}`);
    if (path === '/site/admin/settings/contact.email') return r.fulfill(ok({ ...fixtures['/site/admin/settings'][0], value: 'club@example.org', verified: true, updatedAt: '2026-12-21T09:00:00', updatedBy: 'officer@example.org' }));
    if (path.endsWith('/resend-email')) return r.fulfill(ok({ ...fixtures['/site/admin/guest-registrations'].items[0], delivery: { status: 'SENT', attempts: 7, lastError: null, sentAt: '2026-12-22T09:00:00', nextAttemptAt: null } }));
    if (path.includes('/guest-registrations/')) return r.fulfill(ok({ ...fixtures['/site/admin/guest-registrations'].items[0], status: 'CONTACTED', internalNotes: 'Called' }));
    return r.fulfill(ok(null));
  }
  if (path in fixtures) return r.fulfill(ok(fixtures[path]));
  if (path.endsWith('/file')) return r.fulfill({ status: 404, body: '' });
  if (path.includes('unread')) return r.fulfill(ok({ count: 0, unreadCount: 0 }));
  return r.fulfill(ok([]));
});
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
p.on('dialog', (d) => d.accept());
await p.goto('http://localhost:5174/website'); await p.waitForTimeout(2500);
await p.screenshot({ path: `${out}/adm-overview.png`, fullPage: true });
const tab = async (name) => { await p.getByRole('tab', { name }).click(); await p.waitForTimeout(700); };

await tab('Meetings');
await p.getByRole('button', { name: 'Publish' }).click(); await p.waitForTimeout(300);
await p.getByLabel(/Highlights/).fill('Fixture highlights');
await p.screenshot({ path: `${out}/adm-meeting-modal.png` });
await p.getByRole('button', { name: 'Save', exact: true }).click(); await p.waitForTimeout(600);

await tab('Albums');
await p.getByRole('button', { name: 'Publish' }).click(); await p.waitForTimeout(600);
await p.getByRole('button', { name: 'Move photograph 2 up' }).click();
await p.getByLabel('Category').selectOption('SPECIAL_EVENT');
await p.getByRole('button', { name: 'Save', exact: true }).click(); await p.waitForTimeout(600);

await tab('Executive Council');
await p.screenshot({ path: `${out}/adm-council.png`, fullPage: true });
await p.getByRole('button', { name: 'Add office bearer' }).click(); await p.waitForTimeout(300);
await p.getByLabel('Full name').fill('Fixture Secretary');
await p.getByLabel('Position').selectOption('SECRETARY');
await p.getByLabel(/Show this profile/).check();
await p.getByRole('button', { name: 'Save profile' }).click(); await p.waitForTimeout(600);

await tab('Guest registrations');
await p.getByRole('button', { name: /Fixture Guest/ }).click(); await p.waitForTimeout(300);
{
  // The email to the club: its status on the row, the reason in the details, and a working resend.
  const badge = await p.locator('.ws-mail').first().textContent();
  const reason = await p.getByText(/Not emailed: all 6 attempts failed/).count();
  const where = await p.getByText('Each new one is also emailed to club.inbox@example.org.').count();
  await p.getByRole('button', { name: 'Resend email' }).click(); await p.waitForTimeout(500);
  const sentNotice = await p.getByText('Email sent to club.inbox@example.org.').count();
  const badgeAfter = await p.locator('.ws-mail').first().textContent();
  results.push(`guest email status: badge "${badge}", reason shown ${reason === 1}, recipient shown ${where === 1}; resend -> notice ${sentNotice === 1}, badge "${badgeAfter}"`);
  if (badge !== 'Email failed' || reason !== 1 || where !== 1 || sentNotice !== 1 || badgeAfter !== 'Emailed') problems.push('email delivery status or resend not shown as expected');
  await p.screenshot({ path: `${out}/adm-guest-email.png`, fullPage: true });
}
await p.getByLabel('Status').last().selectOption('CONTACTED');
await p.getByLabel(/Internal notes/).fill('Called');
await p.screenshot({ path: `${out}/adm-guests.png`, fullPage: true });
await p.getByRole('button', { name: 'Save', exact: true }).click(); await p.waitForTimeout(600);

await tab('Settings');
await p.getByLabel('Official club email').fill('club@example.org');
await p.getByLabel('Verified').first().check();
await p.getByRole('button', { name: 'Save' }).first().click(); await p.waitForTimeout(600);
await p.getByRole('button', { name: /Add a question/ }).click();
await p.getByLabel('Question 1', { exact: true }).fill('Fixture question?');
await p.getByLabel('Answer 1', { exact: true }).fill('Fixture answer.');
await p.screenshot({ path: `${out}/adm-settings.png`, fullPage: true });

console.log(sent.join('\n'));
console.log('page errors:', errs);
console.log(results.join('\n'));
if (errs.length) problems.push('page errors');
console.log(problems.length ? `Problems: ${problems.join('; ')}` : 'No problems found.');
if (problems.length) process.exitCode = 1;
await b.close();
