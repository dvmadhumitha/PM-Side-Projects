/*
 * Parole · Numeri: numbers, prices, times and dates, each on one screen.
 *
 *   NumeriHome   the two drills as rows (Ascolta e scrivi, Leggi e di'), then
 *                the eight topics as tiles
 *   NumeriDrill  a round of 8 in four views (Numeri, Prezzi, Ore, Date): the
 *                exam hides answers in numbers, so this is listening practice
 *   NumeriTopic  one topic (#ref-<id>): tap anything to hear it
 *
 * Replaces the long reference page (QuickReference in app.js), whose drill it keeps.
 */
import { useEffect, useRef, useState } from 'react';
import { canListen, isSpeechSupported, listen, recordAttempt, speakLine, speechDeaf, stopSpeech } from '../app.js';
import { En } from '../shell/english.jsx';
import { KINDS, MONTHS, MONTHS_EN, ROUND, hintAt, makeItem, numberWords, rnd, saidIt, tidy, two } from '../exams/numbers.js';
import { IconCheck, IconChevron, IconClock, IconClose, IconPlay, IconSpeaker } from '../shell/icons.jsx';
import ToolTop, { Segments } from '../shell/ToolTop.jsx';

export { numberWords } from '../exams/numbers.js';

const img = (path) => `${import.meta.env.BASE_URL}img/${path}`;

const say = (text) => {
  if (!isSpeechSupported()) return;
  stopSpeech();
  speakLine(text, { rate: 0.9 });
};

/* ---------- Italian number words ---------- */


export function NumeriDrill({ mode, onBack }) {
  const listen = mode !== 'leggi';
  const [kind, setKind] = useState('numeri');
  const [item, setItem] = useState(() => makeItem('numeri'));
  const [answer, setAnswer] = useState('');
  const [state, setState] = useState('ask'); // ask, heard (Leggi e di': the answer was played), right, wrong, end
  const [done, setDone] = useState([]); // { item, ok }
  useEffect(() => () => stopSpeech(), []);

  const restart = (k = kind) => {
    stopSpeech();
    setKind(k);
    setItem(makeItem(k));
    setAnswer('');
    setState('ask');
    setDone([]);
  };
  const mark = (ok) => {
    const next = [...done, { item, ok }];
    setDone(next);
    setState(ok ? 'right' : 'wrong');
    if (next.length === ROUND) {
      recordAttempt({ section: 'ascolto', taskId: `numeri-${kind}-${listen ? 'ascolta' : 'leggi'}`, score: next.filter((d) => d.ok).length, max: ROUND });
    }
  };
  const check = () => {
    if (state !== 'ask' || !answer.trim()) return;
    mark(item.accept.some((a) => tidy(a) === tidy(answer)));
  };
  const next = () => {
    stopSpeech();
    if (done.length === ROUND) {
      setState('end');
      return;
    }
    setItem(makeItem(kind));
    setAnswer('');
    setState('ask');
  };

  const finished = state === 'end';
  const score = done.filter((d) => d.ok).length;

  return (
    <div className="im-page pt">
      <ToolTop title={listen ? 'Ascolta e scrivi' : 'Leggi e di’'} onBack={onBack} />
      <Segments items={KINDS} value={kind} onChange={restart} label="Che cosa" />
      <div className="pt-bar" aria-hidden="true">
        <i style={{ width: `${(done.length / ROUND) * 100}%` }} />
      </div>

      {finished ? (
        <div className="pt-end">
          <p className="pt-score">
            <b>{score}</b> su {ROUND}
          </p>
          <ul className="pt-misses">
            {done
              .filter((d) => !d.ok)
              .map((d, i) => (
                <li key={i}>
                  <button type="button" onClick={() => say(d.item.words)}>
                    <b>{d.item.show}</b>
                    <span>{d.item.words}</span>
                    <IconSpeaker size={18} />
                  </button>
                </li>
              ))}
          </ul>
          <button type="button" className="pt-go" onClick={() => restart()}>
            Ancora
          </button>
        </div>
      ) : (
        <>
          <div className={`pt-stage ${state}`}>
            {listen ? (
              state === 'ask' ? (
                <button type="button" className="pt-play" onClick={() => say(item.words)} aria-label="Ascolta">
                  <IconPlay size={34} />
                </button>
              ) : (
                <ShowAnswer item={item} ok={state === 'right'} />
              )
            ) : state === 'ask' ? (
              <p className="pt-show">{item.show}</p>
            ) : (
              <ShowAnswer item={item} ok={state === 'right'} plain={state === 'heard'} />
            )}
          </div>

          {listen && state === 'ask' && (
            <form
              className="pt-answer"
              onSubmit={(e) => {
                e.preventDefault();
                check();
              }}
            >
              <input
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                inputMode={kind === 'date' ? 'text' : kind === 'numeri' ? 'numeric' : 'decimal'}
                aria-label="Che cosa hai sentito?"
              />
              <button type="submit" className="pt-go" disabled={!answer.trim()}>
                Controlla
              </button>
            </form>
          )}

          {!listen && state === 'ask' && (
            <button
              type="button"
              className="pt-go"
              onClick={() => {
                say(item.words);
                setState('heard');
              }}
            >
              Ascolta
            </button>
          )}

          {!listen && state === 'heard' && (
            <div className="pt-self">
              <button type="button" className="pt-no" onClick={() => mark(false)}>
                <IconClose size={18} /> Da rifare
              </button>
              <button type="button" className="pt-yes" onClick={() => mark(true)}>
                <IconCheck size={18} /> Detto bene
              </button>
            </div>
          )}

          {(state === 'right' || state === 'wrong') && (
            <button type="button" className="pt-go" onClick={next}>
              Avanti
            </button>
          )}
        </>
      )}
    </div>
  );
}

function ShowAnswer({ item, ok, plain }) {
  return (
    <button type="button" className={`pt-answer-card${plain ? '' : ok ? ' ok' : ' no'}`} onClick={() => say(item.words)}>
      {!plain && <span className="pt-mark">{ok ? <IconCheck size={22} /> : <IconClose size={22} />}</span>}
      <b>{item.show}</b>
      <span>{item.words}</span>
    </button>
  );
}

/* ---------- the topics ---------- */

const LETTERS = [
  ['A', 'a'], ['B', 'bi'], ['C', 'ci'], ['D', 'di'], ['E', 'e'], ['F', 'effe'], ['G', 'gi'], ['H', 'acca'], ['I', 'i'],
  ['J', 'i lunga', true], ['K', 'cappa', true], ['L', 'elle'], ['M', 'emme'], ['N', 'enne'], ['O', 'o'], ['P', 'pi'],
  ['Q', 'cu'], ['R', 'erre'], ['S', 'esse'], ['T', 'ti'], ['U', 'u'], ['V', 'vu'], ['W', 'doppia vu', true],
  ['X', 'ics', true], ['Y', 'ipsilon', true], ['Z', 'zeta'],
];
const NUMBERS = [...Array(21).keys(), 30, 40, 50, 60, 70, 80, 90, 100, 1000];
const ORDINALS = ['primo', 'secondo', 'terzo', 'quarto', 'quinto', 'sesto', 'settimo', 'ottavo', 'nono', 'decimo'];
const DAYS = [
  ['lunedì', 'Monday'], ['martedì', 'Tuesday'], ['mercoledì', 'Wednesday'], ['giovedì', 'Thursday'],
  ['venerdì', 'Friday'], ['sabato', 'Saturday'], ['domenica', 'Sunday'],
];
const SEASONS = [
  { it: 'primavera', en: 'spring', lines: [['fa bello', 'it’s nice'], ['piove', 'it’s raining'], ['è mite', 'it’s mild']] },
  { it: 'estate', en: 'summer', lines: [['fa caldo', 'it’s hot'], ['c’è il sole', 'it’s sunny'], ['c’è afa', 'it’s muggy']] },
  { it: 'autunno', en: 'autumn', lines: [['fa fresco', 'it’s cool'], ['c’è nebbia', 'it’s foggy'], ['è nuvoloso', 'it’s cloudy']] },
  { it: 'inverno', en: 'winter', lines: [['fa freddo', 'it’s cold'], ['nevica', 'it’s snowing'], ['c’è vento', 'it’s windy']] },
];
const COLOURS = [
  ['rosso', 'red', '#c8423b'], ['arancione', 'orange', '#e07b2a'], ['giallo', 'yellow', '#e9b824'], ['verde', 'green', '#2f8a4e'],
  ['azzurro', 'light blue', '#4c9bd6'], ['blu', 'blue', '#22408f'], ['viola', 'purple', '#7d4a9e'], ['rosa', 'pink', '#e88aa8'],
  ['marrone', 'brown', '#7a4b2a'], ['grigio', 'grey', '#8f9895'], ['nero', 'black', '#1d1f1e'], ['bianco', 'white', '#ffffff'],
];
// The clock's times. 8:30 answers a different question, so it brings its own.
const TIMES = [
  { t: '1:00', h: 1, m: 0, it: 'È l’una.', en: 'It’s one o’clock.' },
  { t: '2:00', h: 2, m: 0, it: 'Sono le due.', en: 'It’s two o’clock.' },
  { t: '3:15', h: 3, m: 15, it: 'Sono le tre e un quarto.', en: 'It’s quarter past three.' },
  { t: '4:30', h: 4, m: 30, it: 'Sono le quattro e mezza.', en: 'It’s half past four.' },
  { t: '4:45', h: 4, m: 45, it: 'Sono le cinque meno un quarto.', en: 'It’s quarter to five.' },
  { t: '12:00', h: 12, m: 0, it: 'È mezzogiorno.', en: 'It’s noon.' },
  { t: '0:00', h: 0, m: 0, it: 'È mezzanotte.', en: 'It’s midnight.', night: true },
  { t: '8:30', h: 8, m: 30, it: 'Alle otto e mezza.', en: 'At half past eight.', q: 'A che ora parte il treno?', qen: 'What time does the train leave?' },
];
const ASK = { q: 'Che ore sono?', qen: 'What time is it?' };

// An analogue clock in the app's colours. The hands always turn forward to a new time.
function Clock({ h, m, night }) {
  const [turn, setTurn] = useState({ hour: 0, minute: 0 });
  useEffect(() => {
    const ahead = (from, to) => from + ((((to - from) % 360) + 360) % 360);
    setTurn((prev) => ({ hour: ahead(prev.hour, (h % 12) * 30 + m * 0.5), minute: ahead(prev.minute, m * 6) }));
  }, [h, m]);
  return (
    <svg className={`pt-dial${night ? ' night' : ''}`} viewBox="0 0 200 200" aria-hidden="true">
      <circle className="pt-dial-face" cx="100" cy="100" r="94" />
      {[...Array(60).keys()].map((i) => (
        <line key={i} className={i % 5 ? 'pt-dial-min' : 'pt-dial-hour'} x1="100" y1={i % 5 ? 12 : 13} x2="100" y2={i % 5 ? 17 : 25} transform={`rotate(${i * 6} 100 100)`} />
      ))}
      {[12, 3, 6, 9].map((n, i) => {
        const a = (i * Math.PI) / 2;
        return (
          <text key={n} className="pt-dial-num" x={100 + 62 * Math.sin(a)} y={100 - 62 * Math.cos(a) + 8}>
            {n}
          </text>
        );
      })}
      {night ? (
        <path className="pt-dial-sky" d="M118 128a16 16 0 1 1-12-24 13 13 0 0 0 12 24z" />
      ) : h === 12 && m === 0 ? (
        <circle className="pt-dial-sky" cx="100" cy="132" r="8" />
      ) : null}
      <line className="pt-dial-h" x1="100" y1="108" x2="100" y2="58" style={{ transform: `rotate(${turn.hour}deg)` }} />
      <line className="pt-dial-m" x1="100" y1="112" x2="100" y2="30" style={{ transform: `rotate(${turn.minute}deg)` }} />
      <circle className="pt-dial-pin" cx="100" cy="100" r="5" />
    </svg>
  );
}

function OreTopic() {
  const [i, setI] = useState(0);
  const time = TIMES[i];
  const ask = time.q ? time : ASK;
  const pick = (k) => {
    setI(k);
    say(TIMES[k].it);
  };
  return (
    <>
      <button type="button" className="pt-clock-card" onClick={() => say(`${ask.q} ${time.it}`)} aria-label={`Ascolta: ${ask.q} ${time.it}`}>
        <span className="pt-clock-q">
          <b lang="it">{ask.q}</b>
          <En it={ask.q} en={ask.qen} />
        </span>
        <Clock h={time.h} m={time.m} night={time.night} />
        <span className="pt-clock-a">
          <b lang="it">{time.it}</b>
          <En it={time.it} en={time.en} />
        </span>
      </button>
      <div className="pt-times" role="group" aria-label="Orari">
        {TIMES.map((x, k) => (
          <button key={x.t} type="button" className={k === i ? 'on' : ''} onClick={() => pick(k)} aria-pressed={k === i}>
            {x.t}
          </button>
        ))}
      </div>
    </>
  );
}

export const TOPICS = [
  { id: 'alfabeto', title: 'Alfabeto', mark: 'Abc' },
  { id: 'numeri', title: 'Numeri', mark: '123' },
  { id: 'ordinali', title: 'Ordinali', mark: '1°' },
  { id: 'giorni', title: 'Giorni', mark: 'lun' },
  { id: 'mesi', title: 'Mesi', mark: 'gen' },
  { id: 'stagioni', title: 'Stagioni', mark: 'sun' },
  { id: 'colori', title: 'Colori', mark: 'dots' },
  { id: 'ore', title: 'Ore', mark: 'clock' },
];
export const TOPIC_BY_ID = Object.fromEntries(TOPICS.map((t) => [t.id, t]));

/* `live` draws the mark once as the hub opens: the clock's hands settle, the
 * colours arrive one after another, the rest fade up. One pass, then still —
 * and nothing at all when the phone asks for less movement. */
function Mark({ mark, live = false }) {
  const on = live ? ' pt-live' : '';
  if (mark === 'clock')
    return (
      <span className={`pt-clock${on}`} aria-hidden="true">
        <IconClock size={26} />
      </span>
    );
  if (mark === 'dots')
    return (
      <span className={`pt-dots${on}`} aria-hidden="true">
        <i style={{ background: '#c8423b' }} />
        <i style={{ background: '#e9b824' }} />
        <i style={{ background: '#2f8a4e' }} />
        <i style={{ background: '#22408f' }} />
      </span>
    );
  if (mark === 'sun')
    return (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    );
  return <span className={`pt-glyph${on}`}>{mark}</span>;
}

// A word you can tap to hear, with its English underneath while EN is on.
function Say({ it, en, className = '', children }) {
  return (
    <button type="button" className={`pt-say ${className}`} onClick={() => say(it)} aria-label={`Ascolta: ${it}`}>
      {children || <b lang="it">{it}</b>}
      {en && <En it={it} en={en} />}
    </button>
  );
}

export function NumeriTopic({ id, onBack }) {
  const topic = TOPIC_BY_ID[id];
  const [number, setNumber] = useState(1);
  useEffect(() => () => stopSpeech(), []);
  let body = null;
  if (id === 'alfabeto') {
    body = (
      <div className="pt-grid five">
        {LETTERS.map(([letter, name, foreign]) => (
          <Say key={letter} it={name} className={`pt-letter${foreign ? ' foreign' : ''}`}>
            <b>{letter}</b>
            <small>{name}</small>
          </Say>
        ))}
      </div>
    );
  } else if (id === 'numeri') {
    body = (
      <>
        <button type="button" className="pt-number-now" onClick={() => say(numberWords(number))}>
          <b>{number}</b>
          <span>{numberWords(number)}</span>
        </button>
        <div className="pt-grid six">
          {NUMBERS.map((n) => (
            <button
              key={n}
              type="button"
              className={`pt-say pt-num${n === number ? ' on' : ''}`}
              onClick={() => {
                setNumber(n);
                say(numberWords(n));
              }}
            >
              <b>{n}</b>
            </button>
          ))}
        </div>
      </>
    );
  } else if (id === 'ordinali') {
    body = (
      <div className="pt-grid two">
        {ORDINALS.map((w, i) => (
          <Say key={w} it={w} className="pt-ord">
            <span className="pt-ord-n">{i + 1}°</span>
            <b lang="it">{w}</b>
          </Say>
        ))}
      </div>
    );
  } else if (id === 'giorni') {
    body = (
      <div className="pt-list">
        {DAYS.map(([it, en]) => (
          <Say key={it} it={it} en={en} className="pt-row">
            <b lang="it">{it}</b>
            <IconSpeaker size={18} />
          </Say>
        ))}
      </div>
    );
  } else if (id === 'mesi') {
    body = (
      <div className="pt-grid three">
        {MONTHS.map((m, i) => (
          <Say key={m} it={m} en={MONTHS_EN[i]} className="pt-cell" />
        ))}
      </div>
    );
  } else if (id === 'stagioni') {
    body = (
      <div className="pt-grid two seasons">
        {SEASONS.map((s) => (
          <div key={s.it} className="pt-season">
            <Say it={s.it} en={s.en} className="pt-season-name" />
            {s.lines.map(([it, en]) => (
              <Say key={it} it={it} en={en} className="pt-season-line" />
            ))}
          </div>
        ))}
      </div>
    );
  } else if (id === 'colori') {
    body = (
      <div className="pt-grid three">
        {COLOURS.map(([it, en, hex]) => (
          <Say key={it} it={it} en={en} className={`pt-colour-cell${it === 'bianco' || it === 'giallo' ? ' light' : ''}`}>
            <i style={{ background: hex }} aria-hidden="true" />
            <b lang="it">{it}</b>
          </Say>
        ))}
      </div>
    );
  } else if (id === 'ore') {
    body = <OreTopic />;
  }
  return (
    <div className="im-page pt">
      <ToolTop title={topic ? topic.title : 'Numeri'} onBack={onBack} />
      {body}
    </div>
  );
}

/* ---------- Di' i numeri: say it, and I listen ---------- */

/* A number fills the screen, you say it, the app listens. Stuck? The hint
 * opens in three steps — how many words, then the first word, then the whole
 * thing — so it never simply hands over the answer. At the end, not one score
 * but which kind of number tripped you up.
 *
 * Where listening does not work (an iPhone web app: see app.js on WebKit bug
 * 321436) the same drill is typed instead, hints and all, and still counts. */

const SPEAK_ROUND = 10;
const HINT_STEPS = 3;

const KIND_NAME = {
  numeri: ['Numeri', 'Numbers'],
  prezzi: ['Prezzi', 'Prices'],
  ore: ['Ore', 'Times'],
  date: ['Date', 'Dates'],
};


export function Bars({ on }) {
  return (
    <span className={`sp-bars${on ? ' on' : ''}`} aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}

export function SpeakNumbers({ onBack }) {
  const canHear = canListen();
  const [typing, setTyping] = useState(!canHear);
  const [round, setRound] = useState(() => Array.from({ length: SPEAK_ROUND }, () => makeItem(KINDS[rnd(KINDS.length)].id)));
  const [at, setAt] = useState(0);
  const [hint, setHint] = useState(0);
  const [hearing, setHearing] = useState(false);
  const [said, setSaid] = useState('');
  const [typed, setTyped] = useState('');
  const [marks, setMarks] = useState([]); // { kind, ok, hints }
  const session = useRef(null);

  const item = round[at];
  const over = at >= round.length;

  // Nothing may outlive the screen: the microphone above all.
  useEffect(
    () => () => {
      if (session.current) session.current.stop();
      stopSpeech();
    },
    [],
  );

  const settle = (ok) => {
    if (session.current) {
      session.current.stop();
      session.current = null;
    }
    setHearing(false);
    setMarks((m) => [...m, { kind: item.kind, ok, hints: hint }]);
    recordAttempt(ok);
  };

  const hear = () => {
    if (hearing || !canHear) return;
    setSaid('');
    setHearing(true);
    session.current = listen({
      lang: 'it-IT',
      onUpdate: (text) => setSaid(text),
      onEnd: (text) => {
        session.current = null;
        setHearing(false);
        // The watchdog in app.js gives up on devices that never hear anything.
        if (speechDeaf()) {
          setTyping(true);
          return;
        }
        if (text) settle(saidIt(text, item));
      },
    });
    if (session.current) session.current.start();
    else setTyping(true);
  };

  const submit = (e) => {
    e.preventDefault();
    if (!typed.trim()) return;
    settle(saidIt(typed, item));
  };

  const next = () => {
    setSaid('');
    setTyped('');
    setHint(0);
    setAt((n) => n + 1);
  };

  const again = (only) => {
    const pool = only ? round.filter((_, i) => marks[i] && !marks[i].ok) : null;
    setRound(pool && pool.length ? pool : Array.from({ length: SPEAK_ROUND }, () => makeItem(KINDS[rnd(KINDS.length)].id)));
    setMarks([]);
    setAt(0);
    setHint(0);
    setSaid('');
    setTyped('');
  };

  if (over) {
    const right = marks.filter((m) => m.ok).length;
    const byKind = KINDS.map((k) => {
      const mine = marks.filter((m) => m.kind === k.id);
      return { ...k, done: mine.length, ok: mine.filter((m) => m.ok).length };
    }).filter((k) => k.done);
    const hard = byKind.filter((k) => k.ok < k.done);
    return (
      <div className="im-page pt sp">
        <ToolTop title="Di’ i numeri" onBack={onBack} />
        <p className="sp-score">
          {right} su {marks.length}
        </p>
        <p className="pt-sub">
          Hai detto bene {right} numeri su {marks.length}
          <En it="numeri detti bene" en={`You said ${right} of ${marks.length} right`} />
        </p>
        <div className="sp-card">
          <p className="sp-card-t">{hard.length ? 'Da ripassare' : 'Tutto bene'}</p>
          {byKind.map((k) => (
            <p className="sp-line" key={k.id}>
              <span>{KIND_NAME[k.id][0]}</span>
              <b className={k.ok === k.done ? 'ok' : 'no'}>
                {k.ok} su {k.done}
              </b>
            </p>
          ))}
        </div>
        <div className="sp-foot">
          {hard.length > 0 && (
            <button type="button" className="pt-go sp-go" onClick={() => again(true)}>
              Riprova i difficili
            </button>
          )}
          <button type="button" className="tr-again" onClick={() => again(false)}>
            Ricomincia da capo
          </button>
        </div>
      </div>
    );
  }

  const answered = marks.length > at;
  const mark = answered ? marks[at] : null;
  const tip = hint ? hintAt(hint, item) : null;

  return (
    <div className="im-page pt sp">
      <ToolTop title="Di’ i numeri" onBack={onBack} />
      <div className="sp-bar">
        <i style={{ width: `${(at / round.length) * 100}%` }} />
      </div>

      <p className="sp-show" lang="it">
        {item.show}
      </p>
      {!answered && !typing && <p className="pt-sub sp-mid">Dillo ad alta voce</p>}

      {tip && !answered && (
        <div className="sp-hint">
          <span className="sp-hint-k">
            Aiuto · {hint} di {HINT_STEPS}
          </span>
          <p>
            {tip[0]}
            <En it={tip[0]} en={tip[1]} />
          </p>
        </div>
      )}

      {typing ? (
        <form className="sp-type" onSubmit={submit}>
          {!canHear && (
            <p className="sp-deaf">
              Non riesco a sentirti su questo telefono.
              <En it="Non riesco a sentirti su questo telefono." en="I can't hear you on this phone. Write it instead." />
            </p>
          )}
          <input value={typed} onChange={(e) => setTyped(e.target.value)} readOnly={answered} lang="it" aria-label={item.show} placeholder="scrivilo" />
        </form>
      ) : (
        <div className="sp-mic">
          <Bars on={hearing} />
          {said && <p className="sp-said">{said}</p>}
        </div>
      )}

      {answered ? (
        <div className="sp-after">
          <p className={`sp-verdict ${mark.ok ? 'ok' : 'no'}`}>
            {mark.ok ? <IconCheck size={18} /> : <IconClose size={18} />}
            <b>{item.words}</b>
          </p>
          <button type="button" className="pt-go sp-go" onClick={next}>
            Avanti
          </button>
        </div>
      ) : (
        <div className="sp-after">
          {typing ? (
            <button type="button" className="pt-go sp-go" onClick={submit} disabled={!typed.trim()}>
              Controlla
            </button>
          ) : (
            <button type="button" className={`pt-go sp-go${hearing ? ' live' : ''}`} onClick={hearing ? () => settle(saidIt(said, item)) : hear}>
              {hearing ? 'Ti ascolto…' : 'Parla'}
            </button>
          )}
          <button type="button" className="tr-again" onClick={() => setHint((h) => Math.min(HINT_STEPS, h + 1))} disabled={hint >= HINT_STEPS}>
            Aiuto
          </button>
        </div>
      )}
    </div>
  );
}

/* ---------- the hub ---------- */

/* The section outgrew its name: it holds the alphabet, the colours and the
 * days as much as the numbers. "Basi" covers all of it. */
const DRILLS = [
  { id: 'ascolta', title: 'Ascolta e scrivi', en: 'Listen and write', sub: 'Numeri, prezzi, ore e date', photo: img('scenes/supermercato.webp') },
  { id: 'leggi', title: 'Leggi e di’', en: 'Read it aloud', sub: 'Dici il numero, poi lo ascolti', photo: img('scenes/stazione.webp') },
  { id: 'parla', title: 'Di’ i numeri', en: 'Say the numbers', sub: 'Lo dici tu, io ascolto', photo: img('scenes/telefono.webp'), fresh: true },
];

const VIEWS = [
  { id: 'impara', label: 'Impara' },
  { id: 'esercitati', label: 'Esercitati' },
];

export default function NumeriHome({ onGo, onBack }) {
  const [view, setView] = useState('impara');
  return (
    <div className="im-page pt">
      <ToolTop title="Basi" onBack={onBack} />
      <p className="pt-sub">
        Le basi
        <En it="Le basi" en="The basics" />
      </p>
      <Segments items={VIEWS} value={view} onChange={setView} label="Che cosa" />
      {view === 'impara' ? (
        <div className="pt-topics">
          {TOPICS.map((t, i) => (
            <button key={t.id} type="button" className="pt-topic" onClick={() => onGo(`ref-${t.id}`)}>
              <span className="pt-topic-mark" style={{ '--d': `${0.05 * i}s` }}>
                <Mark mark={t.mark} live />
              </span>
              <b>{t.title}</b>
            </button>
          ))}
        </div>
      ) : (
        <ul className="pv-rows pt-drills">
          {DRILLS.map((d) => (
            <li key={d.id}>
              <button type="button" className="pv-row" onClick={() => onGo(`ref-${d.id}`)}>
                <img src={d.photo} alt="" />
                <span className="pv-t">
                  <b>
                    {d.title}
                    {d.fresh && <span className="pt-new">nuovo</span>}
                  </b>
                  <small>{d.sub}</small>
                  <En it={d.title} en={d.en} />
                </span>
                <span className="pv-go" aria-hidden="true">
                  <IconChevron size={20} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
