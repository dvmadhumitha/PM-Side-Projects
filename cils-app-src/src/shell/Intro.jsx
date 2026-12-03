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
// How long it stays: the tagline appears at about 1.1 s and the English at 1.5 s,
// so 4 s leaves time to read both. With reduced motion everything shows at once.
const SHOW_MS = 4000;
const SHOW_REDUCED_MS = 2600;

const alreadySeen = () => {
  try {
    return sessionStorage.getItem(SEEN) === '1';
  } catch {
    return false;
  }
};

const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/*
 * The screen under the intro can wait for it: the welcome starts its little
 * street scene as the intro fades, so nothing plays unseen behind it.
 */
let introOver = alreadySeen();
const waiting = new Set();
function endIntro() {
  if (introOver) return;
  introOver = true;
  waiting.forEach((run) => run());
  waiting.clear();
}
export function whenIntroDone(run) {
  if (introOver) {
    run();
    return () => {};
  }
  waiting.add(run);
  return () => waiting.delete(run);
}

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
    const timer = setTimeout(() => setPhase('leaving'), reducedMotion() ? SHOW_REDUCED_MS : SHOW_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'leaving') return undefined;
    endIntro();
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
