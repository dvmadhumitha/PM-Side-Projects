/*
 * The intro, right after the phone's launch screen. It starts on the same
 * picture (the A… mark and the name "Allora"), the three dots tick like someone
 * pausing on "Allora…", the tagline finishes the sentence, and the app appears.
 *
 * Once per visit (the browser tab, or each time the app is opened). A tap skips
 * it. With reduced motion nothing moves: the tagline is simply there, briefly.
 * Screen readers skip it (it only decorates the moment the app loads).
 */
import { useEffect, useState } from 'react';
import { INTRO_ART } from './intro-art.js';

// "Allora… piano piano si va lontano": the name, the pause, then the tagline
// (little by little you go far, from the proverb «Chi va piano va sano e va lontano»).
export const TAGLINE = { it: 'piano piano si va lontano.', en: 'So… slowly, slowly, you go far.' };

const SEEN = 'allora_intro_seen';
const LEAVE_MS = 380;

const alreadySeen = () => {
  try {
    return sessionStorage.getItem(SEEN) === '1';
  } catch {
    return false;
  }
};

const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function Intro() {
  // on → leaving (fading out) → gone
  const [phase, setPhase] = useState(() => (alreadySeen() ? 'gone' : 'on'));

  useEffect(() => {
    if (phase !== 'on') return undefined;
    try {
      sessionStorage.setItem(SEEN, '1');
    } catch {
      /* private mode: the intro may show again, which is fine */
    }
    const timer = setTimeout(() => setPhase('leaving'), reducedMotion() ? 1400 : 2400);
    return () => clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'leaving') return undefined;
    const timer = setTimeout(() => setPhase('gone'), LEAVE_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  if (phase === 'gone') return null;
  const { mark, word } = INTRO_ART;
  return (
    <div className={`im-intro${phase === 'leaving' ? ' leaving' : ''}`} onClick={() => setPhase('leaving')} aria-hidden="true">
      <svg className="im-intro-mark" viewBox="0 0 120 120">
        <g dangerouslySetInnerHTML={{ __html: mark.ground + mark.a }} />
        {mark.dots.map((dot, i) => (
          <circle key={i} className={`im-intro-dot d${i + 1}`} cx={dot.cx} cy={dot.cy} r={dot.r} fill={dot.fill} />
        ))}
      </svg>
      <svg className="im-intro-word" viewBox={word.viewBox}>
        <g dangerouslySetInnerHTML={{ __html: word.path }} />
      </svg>
      <div className="im-intro-text">
        <p className="im-intro-line" lang="it">
          <span className="im-intro-dots">
            <i />
            <i />
            <i />
          </span>
          {TAGLINE.it}
        </p>
        <p className="im-intro-en">{TAGLINE.en}</p>
      </div>
    </div>
  );
}
