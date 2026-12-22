import { forwardRef } from 'react';
import { CLUB_NAME, WELCOME } from '../config/timeline';

/** One word or phrase split into letters, so each can turn in on its own in 3D. Spaces keep their width. */
function Letters({ text }: { text: string }) {
  return (
    <>
      {Array.from(text).map((ch, i) => (
        <span key={i} className="finale__char" data-char>
          {ch === ' ' ? ' ' : ch}
        </span>
      ))}
    </>
  );
}

/**
 * The finale, on black: WELCOME, then the official Toastmasters International emblem, then the club name.
 * The emblem is shown unaltered (no recolouring, cropping or effects), as the Toastmasters brand guidelines require.
 * Assistive technology reads the whole line once; the separate letters are hidden from it.
 */
export const Finale = forwardRef<HTMLDivElement>(function Finale(_, ref) {
  return (
    <div ref={ref} className="finale" role="heading" aria-level={1} aria-label={`Welcome. ${CLUB_NAME}`}>
      <p className="finale__welcome" data-part="welcome" aria-hidden="true">
        <Letters text={WELCOME} />
      </p>
      <img
        className="finale__logo"
        data-part="logo"
        src="/assets/brand/toastmasters-logo.png"
        alt=""
        width={337}
        height={295}
        decoding="async"
      />
      <p className="finale__name" data-part="name" aria-hidden="true">
        <Letters text={CLUB_NAME} />
      </p>
    </div>
  );
});
