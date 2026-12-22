import { Container } from '../components/ui/Layout';
import { Reveal } from '../components/site/Reveal';
import { FaqList } from '../components/site/FaqList';
import { parseFaq, useSetting, type Faq } from '../lib/settings';
import { useApi } from '../lib/useApi';
import { paragraphs } from '../lib/format';
import type { PublicMeetingDetail } from '../lib/api';
import { COPY, OFFICIAL } from '../content/copy';
import { SectionIntro } from './SectionIntro';
import { GuestForm } from './GuestForm';
import { ImageSlot } from './ImageSlot';
import './join.css';

/** Join Our Club: why, how, the guest registration form (stored by the API) and common questions. */
export function JoinSection() {
  const eligibility = useSetting('join.eligibility');
  const fees = useSetting('join.fees');
  const frequency = useSetting('meetings.frequency') ?? OFFICIAL.schedule.frequency;
  const time = useSetting('meetings.time') ?? OFFICIAL.schedule.time;
  const faqSetting = parseFaq(useSetting('faq'));
  const meetingSlug = new URLSearchParams(window.location.search).get('meeting');
  const meeting = useApi<PublicMeetingDetail>(meetingSlug ? `/public/meetings/${encodeURIComponent(meetingSlug)}` : null);
  const preferredDate = meeting.status === 'ready' && meeting.data.meeting.upcoming ? meeting.data.meeting.startsAt.slice(0, 10) : '';

  const faq: Faq[] = faqSetting ?? [
    { q: 'Do I need previous public-speaking experience?', a: 'No. The club provides opportunities for beginners and experienced speakers to practise and improve.' },
    { q: 'Can I attend a meeting before becoming a member?', a: 'Yes, you can enquire about attending a meeting as a guest. Register using the form and the club will get in touch.' },
    { q: 'What happens during a meeting?', a: 'Meetings include prepared speeches, impromptu speaking (Table Topics), evaluations and other communication activities.' },
    { q: 'How often does the club meet?', a: `${frequency}, ${time}, at ${OFFICIAL.schedule.location}.` },
    { q: 'Is membership free?', a: fees ?? 'Club membership fees and Toastmasters International dues may apply. Contact the club for the current fee structure.' },
    { q: 'How can I become a member?', a: 'Register as a guest, attend a meeting, and the club leadership will explain the membership process.' },
  ];

  return (
    <section id="join" className="page-section join-section" aria-labelledby="join-title">
      <Container>
        <SectionIntro id="join-title" name="Join Our Club" title="Your journey towards confidence starts here." />
        <Reveal className="split join-section__intro">
          <div className="section-lead">
            <p className="join-section__promise">You don’t need to be an experienced speaker to join us. You only need the willingness to learn, participate and grow.</p>
          </div>
          <ul className="benefits">
            {COPY.joinBenefits.map((b) => <li key={b}>{b}</li>)}
          </ul>
        </Reveal>

        <Reveal>
          <ol className="steps">
            {COPY.joinSteps.map((s, i) => (
              <li key={s.title} className="steps__item">
                <span className="steps__no">Step {String(i + 1).padStart(2, '0')}</span>
                <h3 className="steps__title">{s.title}</h3>
                <p className="steps__text">{s.text}</p>
              </li>
            ))}
          </ol>
        </Reveal>

        <div className="split join-form" id="register">
          <div>
            <h3 className="join-form__title">Register as a guest</h3>
            <p className="join-form__lead">Tell us a little about yourself and the club will contact you about attending a meeting.</p>
            {eligibility && <div className="join-form__eligibility">{paragraphs(eligibility).map((p) => <p key={p}>{p}</p>)}</div>}
            {meeting.status === 'ready' && meeting.data.meeting.upcoming && (
              <p className="join-form__meeting">For {meeting.data.meeting.title}{meeting.data.meeting.theme ? `: ${meeting.data.meeting.theme}` : ''}.</p>
            )}
            <ImageSlot className="join-form__image" src="/assets/club/register-guest.jpg" alt="Rathinam Toastmasters Club members at a meeting" ratio="4 / 5" />
          </div>
          <GuestForm key={preferredDate} preferredDate={preferredDate} />
        </div>

        <div className="split join-faq">
          <h3 className="join-form__title">Frequently asked questions</h3>
          <FaqList items={faq} />
        </div>
      </Container>
    </section>
  );
}
