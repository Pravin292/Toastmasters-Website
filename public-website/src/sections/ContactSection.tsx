import { Mail, Phone } from 'lucide-react';
import { Container } from '../components/ui/Layout';
import { Reveal } from '../components/site/Reveal';
import { useSetting, useSocialLinks } from '../lib/settings';
import { CAMPUS } from '../content/copy';
import { SectionIntro } from './SectionIntro';
import { ContactForm } from './ContactForm';
import './contact.css';

/**
 * Contact, merged with the closing "Your Voice Has a Place Here" band: one section on the band's evening background
 * (.closing, whose look is fixed by the club: do not restyle it). Find us on the left, the message form on the right.
 * Email, phone and social links appear only once an officer has entered and verified them.
 */
export function ContactSection() {
  const email = useSetting('contact.email');
  const phone = useSetting('contact.phone');
  const socials = useSocialLinks();
  const [club, ...address] = CAMPUS.lines;
  return (
    <section id="contact" className="closing tone-dark contact-closing" aria-labelledby="contact-title">
      <Container className="contact-closing__inner">
        <SectionIntro
          id="contact-title"
          name="Your voice has a place here"
          title="We’d love to hear from you."
          lead={<p>Have a question, want to attend a meeting or interested in collaborating with us? Get in touch.</p>}
        />
        <Reveal className="contact-closing__grid">
          <div className="contact-closing__find">
            <h3 className="contact-closing__heading">Find us</h3>
            <address className="contact-closing__address">
              <strong>{club}</strong>
              {address.map((l) => <span key={l}>{l}</span>)}
            </address>
            {(email || phone) && (
              <ul className="contact-closing__lines" role="list">
                {email && <li><Mail size={17} aria-hidden="true" /><a href={`mailto:${email}`}>{email}</a></li>}
                {phone && <li><Phone size={17} aria-hidden="true" /><a href={`tel:${phone.replace(/[^+0-9]/g, '')}`}>{phone}</a></li>}
              </ul>
            )}
            {socials.length > 0 && (
              <ul className="contact-closing__social" role="list" aria-label="The club elsewhere">
                {socials.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a></li>)}
              </ul>
            )}
          </div>
          <div className="contact-closing__form">
            <h3 className="contact-closing__heading">Send a message</h3>
            <p className="contact-closing__lead">The club’s officers read every message and reply by email.</p>
            <ContactForm />
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
