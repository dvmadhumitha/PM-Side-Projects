/*
 * The welcome. Two neighbours, Luca and signora Rosa, chat across the street
 * from their balconies while the learner gives a name and an email; once a
 * name is typed, they turn and greet the learner by it.
 *
 *   the drawing     welcome-scene.svg, the app's only drawing (a one-off for this screen)
 *   the movement    welcome.css: shutters, the cat, the washing, watering, steam;
 *                   the nods below are timed to what is said
 *   the timing      it all starts as the intro fades, so nothing plays unseen
 *   reduced motion  nothing moves: the first exchange, or the greeting, is simply there
 *
 * Holding a speech bubble translates it, like any text in the app.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { ha as saveVisitor, ma as looksLikeEmail } from '../app.js';
import { whenIntroDone } from './Intro.jsx';
import scene from './welcome-scene.svg?raw';

// What they say, in seconds from the start: the logo's three dots first (someone
// is about to speak), then the line. The last two stay until a name is typed.
const SCRIPT = [
  { who: 'luca', text: 'Buongiorno, signora Rosa!', dots: 0.7, at: 1.3, out: 4.2 },
  { who: 'rosa', text: 'Ciao, Luca! Come va?', dots: 2, at: 2.6, out: 6 },
  { who: 'luca', text: 'Bene, grazie! E lei?', dots: 4.3, at: 4.9 },
  { who: 'rosa', text: 'Benissimo! Un caffè?', dots: 6.1, at: 6.7 },
];

const greeting = (name) => [
  { who: 'rosa', text: `Piacere, ${name}!`, at: 0.05 },
  { who: 'luca', text: `Ciao, ${name}!`, at: 0.4 },
];

// Who moves when: a nod as each one speaks, and Luca raises his cup.
const SCRIPT_MOVES = [
  ['luca', 1.3],
  ['rosa', 2.6],
  ['luca', 4.9],
  ['cup', 4.9],
  ['rosa', 6.7],
];
const GREETING_MOVES = [
  ['rosa', 0.05],
  ['luca', 0.4],
  ['cup', 0.4],
];
const MOVES = {
  luca: { part: '.wl-head.luca', ms: 550, frames: [{ transform: 'none' }, { transform: 'rotate(6deg)' }, { transform: 'none' }] },
  rosa: { part: '.wl-head.rosa', ms: 550, frames: [{ transform: 'none' }, { transform: 'rotate(-6deg)' }, { transform: 'none' }] },
  cup: {
    part: '.wl-cup',
    ms: 800,
    frames: [
      { transform: 'none' },
      { transform: 'translateY(-5px) rotate(-12deg)', offset: 0.45 },
      { transform: 'translateY(-5px) rotate(-12deg)', offset: 0.6 },
      { transform: 'none' },
    ],
  },
};

const NAME_PAUSE_MS = 700;
const NAME_MAX = 14;

const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = () => typeof matchMedia === 'function' && matchMedia('(pointer: fine)').matches;

// "madhumitha d v" → "Madhumitha": the first name, as a neighbour would say it.
function firstName(full) {
  const first = (full || '').trim().split(/\s+/)[0] || '';
  const short = first.length > NAME_MAX ? `${first.slice(0, NAME_MAX - 1)}…` : first;
  return short.charAt(0).toLocaleUpperCase('it') + short.slice(1);
}

function Say({ who, at, out, still, children }) {
  const style = still ? undefined : { '--in': `${at}s`, ...(out != null ? { '--out': `${out}s` } : {}) };
  return (
    <span className={`wl-say ${who}`} lang="it" style={style}>
      {children}
    </span>
  );
}

function Dots({ who, from, to }) {
  return (
    <span className={`wl-typing ${who}`} style={{ '--in': `${from}s`, '--out': `${to}s` }}>
      <i />
      <i />
      <i />
    </span>
  );
}

export default function Welcome({ onDone }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [greetName, setGreetName] = useState('');
  const stageRef = useRef(null);
  const still = useMemo(reducedMotion, []);
  const focusName = useMemo(finePointer, []);

  useEffect(() => whenIntroDone(() => setPlaying(true)), []);

  // The neighbours answer once the typing pauses, and only to a real name.
  useEffect(() => {
    const first = firstName(name);
    const timer = setTimeout(() => setGreetName(first.length >= 2 ? first : ''), first ? NAME_PAUSE_MS : 0);
    return () => clearTimeout(timer);
  }, [name]);

  // The nods and the cup, timed to whatever is being said.
  useEffect(() => {
    const stage = stageRef.current;
    if (!playing || still || !stage) return undefined;
    const running = (greetName ? GREETING_MOVES : SCRIPT_MOVES)
      .map(([who, at]) => {
        const part = stage.querySelector(MOVES[who].part);
        return part && part.animate
          ? part.animate(MOVES[who].frames, { duration: MOVES[who].ms, delay: at * 1000, easing: 'ease-in-out' })
          : null;
      })
      .filter(Boolean);
    return () => running.forEach((move) => move.cancel());
  }, [playing, still, greetName]);

  async function submit(event) {
    event.preventDefault();
    if (!name.trim()) return setError('Scrivi il tuo nome. / Type your name.');
    if (!looksLikeEmail(email)) return setError('Questa email non sembra giusta: la controlli? / Check your email.');
    setError('');
    setSaving(true);
    await saveVisitor({ name, email, reason: '' });
    setSaving(false);
    onDone();
  }

  let talk = null;
  if (greetName) {
    talk = greeting(greetName).map((line) => (
      <Say key={line.who} who={line.who} at={line.at} still={still}>
        {line.text}
      </Say>
    ));
  } else if (still) {
    talk = SCRIPT.slice(0, 2).map((line) => (
      <Say key={line.text} who={line.who} still>
        {line.text}
      </Say>
    ));
  } else if (playing) {
    talk = SCRIPT.flatMap((line) => [
      <Dots key={`${line.text}-dots`} who={line.who} from={line.dots} to={line.at} />,
      <Say key={line.text} who={line.who} at={line.at} out={line.out}>
        {line.text}
      </Say>,
    ]);
  }

  return (
    <div className={`gate-wrap wl${playing && !still ? ' playing' : ''}`}>
      <div className="gate-photo wl-stage" ref={stageRef}>
        <div className="wl-art" dangerouslySetInnerHTML={{ __html: scene }} />
        <div className="gate-brand">
          <h1 className="gate-title">
            Allora
            <span className="wl-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          </h1>
          <span className="gate-over">CILS · CELI · PLIDA · A1–B2</span>
          <p className="wl-tagline">
            Parla con gli italiani.
            <br />
            Supera l’esame.
          </p>
        </div>
        {/* Keyed by the name, so a new name makes them greet again. */}
        <div className="wl-talk" key={greetName || 'script'} aria-hidden="true">
          {talk}
        </div>
      </div>

      <form className="gate-card" onSubmit={submit} noValidate>
        {/* Each field is asked as a question, above its box. */}
        <label className="gate-label wl-ask">
          <span className="wl-q">Come ti chiami?</span>
          <input
            className="gate-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Il tuo nome"
            autoComplete="given-name"
            autoFocus={focusName}
          />
        </label>
        <label className="gate-label wl-ask">
          <span className="wl-q">Qual è la tua email?</span>
          <input
            className="gate-input"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nome@esempio.com"
            autoComplete="email"
          />
        </label>
        {error && (
          <div className="gate-err" role="alert">
            {error}
          </div>
        )}
        <button className="btn primary gate-btn" type="submit" disabled={saving}>
          {saving ? 'Un attimo…' : 'Inizia a esercitarti'}
        </button>
        <p className="gate-fine">I tuoi dati restano su questo dispositivo.</p>
      </form>
    </div>
  );
}
