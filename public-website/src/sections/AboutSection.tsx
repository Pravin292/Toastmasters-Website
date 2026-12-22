import { Container } from '../components/ui/Layout';
import { Reveal } from '../components/site/Reveal';
import { useSetting } from '../lib/settings';
import { paragraphs } from '../lib/format';
import { ABOUT } from '../content/copy';
import { SkillsShowcase } from './SkillsShowcase';
import { SectionIntro, SubHeading } from './SectionIntro';
import './about.css';

/** About Us, in the club's own words (officers can replace the text from Settings → "Our story"). */
export function AboutSection() {
  const story = useSetting('about.story');
  const paras = story ? paragraphs(story) : [...ABOUT.paragraphs];
  return (
    <section id="about" className="page-section about-section" aria-labelledby="about-title">
      <Container>
        <SectionIntro id="about-title" name="About Us" title="Every voice has a story worth sharing." />
        <Reveal className="about-section__story">
          <p className="about-section__opening">{paras[0]}</p>
          {paras.length > 1 && (
            <div className="prose about-section__more">
              {paras.slice(1).map((p) => <p key={p}>{p}</p>)}
            </div>
          )}
        </Reveal>
        <Reveal as="p" className="motto">
          {/* Three statements, one per line (screen readers read them as the one sentence). */}
          {ABOUT.motto.split(/(?<=\.)\s+/).map((line) => <span key={line} className="motto__line">{line}</span>)}
        </Reveal>
        <SubHeading id="skills-title">Skills that stay with you</SubHeading>
        <SkillsShowcase />
      </Container>
    </section>
  );
}
