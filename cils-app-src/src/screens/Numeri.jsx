/*
 * Parole · Numeri: numbers, prices, times and dates, each on one screen.
 *
 *   NumeriHome   the two drills as rows (Ascolta e scrivi, Leggi e di'), then
 *                the eight topics as tiles
 *   NumeriDrill  a round of 8 in four views (Numeri, Prezzi, Ore, Date): the
 *                exam hides answers in numbers, so this is listening practice
 *   NumeriTopic  one topic (#ref-<id>), each with its own picture: tap anything
 *                to hear it. Prezzi (#ref-prezzi) is a lesson (Lesson.jsx).
 *
 * Replaces the long reference page (QuickReference in app.js), whose drill it keeps.
 */
import { useEffect, useRef, useState } from 'react';
import { canListen, isSpeechSupported, listen, recordAttempt, speakLine, speechDeaf, stopSpeech } from '../app.js';
import { En } from '../shell/english.jsx';
import { KINDS, MONTHS, MONTHS_EN, ROUND, hintAt, makeItem, numberWords, rnd, saidIt, tidy, two } from '../exams/numbers.js';
import { IconCheck, IconChevron, IconClock, IconClose, IconPlay, IconSpeaker } from '../shell/icons.jsx';
import ToolTop, { Segments } from '../shell/ToolTop.jsx';
import { markDone } from '../exams/progress.js';
import TriesChip from './Tries.jsx';

export { numberWords } from '../exams/numbers.js';

const img = (path) => `${import.meta.env.BASE_URL}img/${path}`;

const say = (text) => {
  if (!isSpeechSupported()) return;
  stopSpeech();
  speakLine(text, { rate: 0.9 });
};

// The id a Basi drill keeps its attempts under: one per drill and kind.
const drillId = (kind, mode) => `numeri-${kind}-${mode === 'leggi' ? 'leggi' : 'ascolta'}`;


export function NumeriDrill({ mode, kind: firstKind = 'numeri', onBack }) {
  const listen = mode !== 'leggi';
  const [kind, setKind] = useState(firstKind);
  const [item, setItem] = useState(() => makeItem(firstKind));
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
      const score = next.filter((d) => d.ok).length;
      recordAttempt({ section: 'ascolto', taskId: drillId(kind, mode), score, max: ROUND });
      markDone(drillId(kind, mode), score, ROUND);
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
      <ToolTop title={listen ? 'Ascolta e scrivi' : 'Leggi e di’'} onBack={onBack}>
        <TriesChip id={drillId(kind, mode)} title={`${listen ? 'Ascolta e scrivi' : 'Leggi e di’'} · ${KINDS.find((k) => k.id === kind).label}`} onRestart={() => restart()} />
      </ToolTop>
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
  ['A', 'a', 'Ancona'], ['B', 'bi', 'Bologna'], ['C', 'ci', 'Como'], ['D', 'di', 'Domodossola'], ['E', 'e', 'Empoli'], ['F', 'effe', 'Firenze'],
  ['G', 'gi', 'Genova'], ['H', 'acca', 'hotel'], ['I', 'i', 'Imola'], ['J', 'i lunga', 'jolly', true], ['K', 'cappa', '', true], ['L', 'elle', 'Livorno'],
  ['M', 'emme', 'Milano'], ['N', 'enne', 'Napoli'], ['O', 'o', 'Otranto'], ['P', 'pi', 'Palermo'], ['Q', 'cu', 'Quarto'], ['R', 'erre', 'Roma'],
  ['S', 'esse', 'Savona'], ['T', 'ti', 'Torino'], ['U', 'u', 'Udine'], ['V', 'vu', 'Venezia'], ['W', 'doppia vu', 'Washington', true],
  ['X', 'ics', '', true], ['Y', 'ipsilon', 'yacht', true], ['Z', 'zeta', 'Zara'],
];
const VOWELS = 'AEIOU';
const ORDINALS = ['primo', 'secondo', 'terzo', 'quarto', 'quinto', 'sesto', 'settimo', 'ottavo', 'nono', 'decimo'];
const ORDINALS_EN = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
// Monday to Friday keep the name of their planet; the weekend has its own story.
const DAYS = [
  ['lunedì', 'Monday', 'Luna', 'luna'], ['martedì', 'Tuesday', 'Marte', 'marte'], ['mercoledì', 'Wednesday', 'Mercurio', 'mercurio'],
  ['giovedì', 'Thursday', 'Giove', 'giove'], ['venerdì', 'Friday', 'Venere', 'venere'],
];
const WEEKEND = [
  ['sabato', 'Saturday', 'shabbat'],
  ['domenica', 'Sunday', 'il Signore'],
];
const SEASON_OF = ['inverno', 'inverno', 'primavera', 'primavera', 'primavera', 'estate', 'estate', 'estate', 'autunno', 'autunno', 'autunno', 'inverno'];
const SEASONS = [
  { it: 'primavera', en: 'spring', color: '#4f9d5d', lines: [['fa bello', 'it’s nice'], ['piove', 'it’s raining']] },
  { it: 'estate', en: 'summer', color: '#e0a526', lines: [['fa caldo', 'it’s hot'], ['c’è il sole', 'it’s sunny']] },
  { it: 'autunno', en: 'autumn', color: '#c4652f', lines: [['fa fresco', 'it’s cool'], ['c’è nebbia', 'it’s foggy']] },
  { it: 'inverno', en: 'winter', color: '#4c7fb8', lines: [['fa freddo', 'it’s cold'], ['nevica', 'it’s snowing']] },
];
const SEASON_COLOR = Object.fromEntries(SEASONS.map((x) => [x.it, x.color]));
const SEASON_EN = Object.fromEntries(SEASONS.map((x) => [x.it, x.en]));
const RHYME = 'Trenta giorni ha novembre, con april, giugno e settembre; di ventotto ce n’è uno, tutti gli altri ne han trentuno.';
// [masculine, feminine, English, colour]: the ending changes only for -o.
const COLOURS = [
  ['rosso', 'rossa', 'red', '#c8423b'], ['arancione', 'arancione', 'orange', '#e07b2a'], ['giallo', 'gialla', 'yellow', '#e9b824'],
  ['verde', 'verde', 'green', '#2f8a4e'], ['azzurro', 'azzurra', 'light blue', '#4c9bd6'], ['blu', 'blu', 'blue', '#22408f'],
  ['viola', 'viola', 'purple', '#7d4a9e'], ['rosa', 'rosa', 'pink', '#e88aa8'], ['marrone', 'marrone', 'brown', '#7a4b2a'],
  ['grigio', 'grigia', 'grey', '#8f9895'], ['nero', 'nera', 'black', '#1d1f1e'], ['bianco', 'bianca', 'white', '#ffffff'],
];
const THINGS = [
  { id: 'm', label: 'un cappotto', say: 'un cappotto' },
  { id: 'f', label: 'una borsa', say: 'una borsa' },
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
  { id: 'alfabeto', title: 'Alfabeto', mark: 'abc' },
  { id: 'numeri', title: 'Numeri', mark: '47' },
  { id: 'prezzi', title: 'Prezzi', mark: 'tag', lesson: 'prezzi' },
  { id: 'ordinali', title: 'Ordinali', mark: 'house' },
  { id: 'giorni', title: 'Giorni', mark: 'week' },
  { id: 'mesi', title: 'Mesi', mark: 'wheel' },
  { id: 'stagioni', title: 'Stagioni', mark: 'photos' },
  { id: 'colori', title: 'Colori', mark: 'dots' },
  { id: 'ore', title: 'Ore', mark: 'clock' },
];
export const TOPIC_BY_ID = Object.fromEntries(TOPICS.map((t) => [t.id, t]));

// One slice of a ring, for the year wheel.
function slice(cx, cy, outer, inner, from, to) {
  const at = (r, a) => [cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)];
  const [x0, y0] = at(outer, from);
  const [x1, y1] = at(outer, to);
  const [x2, y2] = at(inner, to);
  const [x3, y3] = at(inner, from);
  const f = (n) => n.toFixed(1);
  return `M${f(x0)} ${f(y0)}A${outer} ${outer} 0 0 1 ${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}A${inner} ${inner} 0 0 0 ${f(x3)} ${f(y3)}Z`;
}

/* Each tile shows a little of what is inside. `live` draws it once as the hub
 * opens: one pass, then still, and nothing when the phone asks for less movement. */
function Mark({ mark, live = false }) {
  const on = live ? ' pt-live' : '';
  if (mark === 'clock')
    return (
      <span className={`pt-clock${on}`} aria-hidden="true">
        <IconClock size={30} />
      </span>
    );
  if (mark === 'dots')
    return (
      <span className={`pt-dots big${on}`} aria-hidden="true">
        <i style={{ background: '#c8423b' }} />
        <i style={{ background: '#e9b824' }} />
        <i style={{ background: '#2f8a4e' }} />
        <i style={{ background: '#22408f' }} />
      </span>
    );
  if (mark === 'abc')
    return (
      <span className={`pt-glyph pt-abc${on}`} aria-hidden="true">
        <span>A</span>bc
      </span>
    );
  if (mark === '47')
    return (
      <span className={`pt-glyph pt-47${on}`} aria-hidden="true">
        <span className="t">4</span>
        <span className="u">7</span>
      </span>
    );
  if (mark === 'tag')
    return (
      <span className={`pt-minitag${on}`} aria-hidden="true">
        <span className="e">2</span>,<span className="c">50</span>
      </span>
    );
  if (mark === 'house')
    return (
      <svg className={on} width="44" height="50" viewBox="0 0 44 50" aria-hidden="true">
        <rect x="2" y="2" width="32" height="46" rx="4" fill="#e9dfc9" stroke="#c9b88f" strokeWidth="2" />
        {[8, 19, 30].flatMap((y) => [7, 18].map((x) => <rect key={`${x}-${y}`} x={x} y={y} width="7" height="7" rx="1.5" fill="#cfe0ea" stroke="#b3a17b" strokeWidth="1.2" />))}
        <rect x="12" y="38" width="10" height="10" rx="2" fill="#8a6a3d" />
        <rect x="36" y="6" width="6" height="42" rx="2" fill="#e2ddd0" />
        <rect x="36" y="17" width="6" height="11" rx="2" fill="#1e6b4f" />
      </svg>
    );
  if (mark === 'week')
    return (
      <svg className={on} width="66" height="34" viewBox="0 0 66 34" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <rect key={i} x={2 + i * 9} y="6" width="7" height="22" rx="3" fill={i > 4 ? '#e9a27f' : '#9cc7ad'} />
        ))}
      </svg>
    );
  if (mark === 'wheel')
    return (
      <svg className={on} width="48" height="48" viewBox="0 0 48 48" aria-hidden="true">
        {SEASON_OF.map((season, i) => (
          <path key={i} d={slice(24, 24, 22, 12, -105 + i * 30, -75 + i * 30)} fill={SEASON_COLOR[season]} stroke="#fff" strokeWidth="1.5" />
        ))}
      </svg>
    );
  return <span className={`pt-glyph${on}`}>{mark}</span>;
}

/* Numeri: a ten and a unit make the number, in their colours; 21 and 28 lose
 * the ten's last vowel, and a compound ending in tre takes the accent. */
function NumberBuilder() {
  const [pick, setPick] = useState({ tens: 40, unit: 7 });
  const n = pick.n !== undefined ? pick.n : pick.tens + (pick.unit || 0);
  const compound = pick.n === undefined && pick.unit;
  const choose = (next) => {
    setPick(next);
    const value = next.n !== undefined ? next.n : next.tens + (next.unit || 0);
    say(numberWords(value));
  };
  const tensWord = compound ? numberWords(pick.tens) : '';
  const drops = compound && (pick.unit === 1 || pick.unit === 8);
  const unitWord = compound ? (pick.unit === 3 ? 'tré' : numberWords(pick.unit)) : '';
  const tap = (value) => {
    if (value < 10) choose(pick.n === undefined && pick.tens ? { tens: pick.tens, unit: value } : { n: value });
    else if (value < 20 || value >= 100) choose({ n: value });
    else choose({ tens: value, unit: 0 });
  };
  const on = (value) => (value < 10 ? (pick.n === undefined ? pick.unit === value && compound : pick.n === value) : value < 20 || value >= 100 ? pick.n === value : pick.n === undefined && pick.tens === value);
  const cell = (value, kind) => (
    <button key={value} type="button" className={`pt-ncell ${kind}${on(value) ? ' on' : ''}`} onClick={() => tap(value)}>
      {value}
    </button>
  );
  return (
    <>
      <button type="button" className="pt-builder" onClick={() => say(numberWords(n))} aria-label={`Ascolta: ${numberWords(n)}`}>
        <span className="pt-builder-row">
          <b className="pt-builder-n">
            {compound ? (
              <>
                <span className="t">{String(pick.tens)[0]}</span>
                <span className="u">{pick.unit}</span>
              </>
            ) : (
              n
            )}
          </b>
          <span className="pt-builder-say">
            <IconSpeaker size={20} />
          </span>
        </span>
        <span className="pt-builder-w">
          {compound ? (
            <>
              <span className="t">
                {drops ? (
                  <>
                    {tensWord.slice(0, -1)}
                    <s>{tensWord.slice(-1)}</s>
                  </>
                ) : (
                  tensWord
                )}
              </span>
              +<span className="u">{unitWord}</span>
              <span className="r">= {numberWords(n)}</span>
            </>
          ) : (
            <span className="r">{numberWords(n)}</span>
          )}
        </span>
      </button>
      <div className="pt-ngrid" role="group" aria-label="Numeri">
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((v) => cell(v, 'u'))}
        <span className="pt-ngap" />
        {[10, 11, 12, 13, 14, 15, 16, 17, 18, 19].map((v) => cell(v, ''))}
        <span className="pt-ngap" />
        {[20, 30, 40, 50, 60, 70, 80, 90, 100, 1000].map((v) => cell(v, v < 100 ? 't' : ''))}
      </div>
    </>
  );
}

/* Ordinali: a building from the ground floor up; the lift goes to the floor you
 * tap, and that floor reads as you would say it: «il terzo piano», «l’ottavo piano». */
const floorName = (k) => (k ? `${/^[aeiou]/.test(ORDINALS[k - 1]) ? 'l’' : 'il '}${ORDINALS[k - 1]} piano` : 'il piano terra');

function Building() {
  const [floor, setFloor] = useState(3);
  const go = (k) => {
    setFloor(k);
    say(floorName(k));
  };
  const floors = [...Array(11).keys()].reverse();
  return (
    <div className="pt-house">
      <div className="pt-house-b" aria-hidden="true">
        {floors.map((k) => (
          <span key={k} className={`pt-floor${k === floor ? ' on' : ''}`}>
            {k === 0 ? <i className="door" /> : <i />}
            <i />
            {k ? <i /> : null}
            <span className={`lift${k === floor ? ' here' : ''}`} />
          </span>
        ))}
        <span className="pt-street" />
      </div>
      <div className="pt-house-l">
        {floors.map((k) => (
          <button key={k} type="button" className={`pt-flabel${k === floor ? ' on' : ''}`} onClick={() => go(k)}>
            <span className="n">{k ? `${k}°` : 'T'}</span>
            {k === floor ? (
              <span className="pt-flabel-t">
                <b lang="it">{floorName(k)}</b>
                <En it={floorName(k)} en={k ? `the ${ORDINALS_EN[k - 1]} floor` : 'the ground floor'} />
              </span>
            ) : (
              <b lang="it">{k ? ORDINALS[k - 1] : 'piano terra'}</b>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

function Planet({ kind }) {
  if (kind === 'luna')
    return (
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
        <path d="M18.5 4.5a10 10 0 1 0 5 16.2A9 9 0 0 1 18.5 4.5z" fill="#e8c95c" />
      </svg>
    );
  const look = {
    marte: ['#c8523b', '#9c3a28'],
    mercurio: ['#a3aaa6', '#868e8a'],
    giove: ['#e2b57e', '#b9814a'],
    venere: ['#efd27a', '#f6e7b0'],
  }[kind];
  const r = kind === 'mercurio' ? 7.5 : kind === 'giove' ? 12 : 10;
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
      <circle cx="14" cy="14" r={r} fill={look[0]} />
      {kind === 'giove' && <rect x="2" y="12" width="24" height="3" fill={look[1]} />}
      {kind === 'marte' && <circle cx="10.5" cy="11" r="2.2" fill={look[1]} />}
      {kind === 'venere' && <circle cx="14" cy="14" r="6" fill={look[1]} />}
      {kind === 'mercurio' && <circle cx="12" cy="12" r="1.6" fill={look[1]} />}
    </svg>
  );
}

/* Giorni: Monday to Friday with their planets, then the weekend. */
function Week() {
  const row = ([it, en, origin, planet]) => (
    <button key={it} type="button" className="pt-day" onClick={() => say(it)} aria-label={`Ascolta: ${it}`}>
      {planet ? <Planet kind={planet} /> : <span className="pt-day-dot" aria-hidden="true" />}
      <span className="pt-day-t">
        <b lang="it">{it}</b>
        <En it={it} en={en} />
      </span>
      <small>{origin}</small>
      <IconSpeaker size={18} />
    </button>
  );
  return (
    <div className="pt-days">
      {DAYS.map(row)}
      <div className="pt-weekend">
        <small className="pt-weekend-t">il fine settimana</small>
        {WEEKEND.map(([it, en, origin]) => row([it, en, origin, null]))}
      </div>
    </div>
  );
}

/* Mesi: the year as a wheel in the colours of its seasons, and the rhyme. */
function YearWheel() {
  const [m, setM] = useState(new Date().getMonth());
  const pickMonth = (i) => {
    setM(i);
    say(MONTHS[i]);
  };
  const season = SEASON_OF[m];
  return (
    <>
      <div className="pt-wheel">
        <svg viewBox="0 0 330 330" role="group" aria-label="I mesi">
          {MONTHS.map((name, i) => {
            const mid = ((-90 + i * 30) * Math.PI) / 180;
            const dx = i === m ? 8 * Math.cos(mid) : 0;
            const dy = i === m ? 8 * Math.sin(mid) : 0;
            return (
              <g key={name} role="button" tabIndex={0} aria-label={name} onClick={() => pickMonth(i)} onKeyDown={(e) => e.key === 'Enter' && pickMonth(i)}>
                <path d={slice(165 + dx, 165 + dy, 152, 84, -105 + i * 30, -75 + i * 30)} fill={SEASON_COLOR[SEASON_OF[i]]} stroke="#f7f4ec" strokeWidth="3" opacity={i === m ? 1 : 0.86} />
                <text x={165 + dx + 118 * Math.cos(mid)} y={165 + dy + 118 * Math.sin(mid) + 6} textAnchor="middle" className={`pt-wheel-m${i === m ? ' on' : ''}`}>
                  {name.slice(0, 3)}
                </text>
              </g>
            );
          })}
          <text x="165" y="168" textAnchor="middle" className="pt-wheel-c">
            {MONTHS[m]}
          </text>
          <text x="165" y="194" textAnchor="middle" className="pt-wheel-s" style={{ fill: SEASON_COLOR[season] }}>
            {season}
          </text>
        </svg>
      </div>
      <En it={MONTHS[m]} en={`${MONTHS_EN[m]} · ${SEASON_EN[season]}`} className="pt-wheel-en" />
      <button type="button" className="pt-rhyme" onClick={() => say(RHYME)}>
        <span lang="it">
          <b>Trenta</b> giorni ha novembre,
          <br />
          con april, giugno e settembre;
          <br />
          di <b>ventotto</b> ce n’è uno,
          <br />
          tutti gli altri ne han <b>trentuno</b>.
        </span>
        <IconSpeaker size={18} />
      </button>
    </>
  );
}

/* Stagioni: a photo for each, and two things to say about the weather. */
function SeasonCards() {
  return (
    <div className="pt-seas">
      {SEASONS.map((x) => (
        <div key={x.it} className="pt-sea">
          <button type="button" className="pt-sea-ph" onClick={() => say(x.it)} aria-label={`Ascolta: ${x.it}`}>
            <img src={img(`cards/${x.it}.webp`)} alt="" />
            <b lang="it">{x.it}</b>
          </button>
          {x.lines.map(([it, en]) => (
            <button key={it} type="button" className="pt-sea-ln" onClick={() => say(it)}>
              <span>
                <b lang="it">{it}</b>
                <En it={it} en={en} />
              </span>
              <IconSpeaker size={16} />
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

/* Colori: big swatches; with «una borsa» the endings that change stand out. */
function Colours() {
  const [thing, setThing] = useState('m');
  const noun = THINGS.find((t) => t.id === thing);
  return (
    <>
      <Segments items={THINGS} value={thing} onChange={setThing} label="Con che cosa" />
      <div className="pt-cols">
        {COLOURS.map(([m, f, en, hex]) => {
          const word = thing === 'f' ? f : m;
          const changed = thing === 'f' && f !== m;
          return (
            <button key={m} type="button" className="pt-col" onClick={() => say(`${noun.say} ${word}`)} aria-label={`Ascolta: ${noun.say} ${word}`}>
              <i style={{ background: hex }} className={hex === '#ffffff' ? 'white' : ''} aria-hidden="true" />
              <b lang="it">
                {changed ? (
                  <>
                    {word.slice(0, -1)}
                    <em>{word.slice(-1)}</em>
                  </>
                ) : (
                  word
                )}
              </b>
              <En it={word} en={en} />
            </button>
          );
        })}
      </div>
    </>
  );
}

/* Alfabeto: the vowels green, the five foreign letters dashed; a tap gives the
 * letter's name and the city Italians spell it with on the phone. */
function Alphabet() {
  const [at, setAt] = useState('M');
  const [letter, name, city] = LETTERS.find((l) => l[0] === at);
  const line = city ? `${letter} come ${city}` : name;
  const pickLetter = (l) => {
    setAt(l[0]);
    say(l[2] ? `${l[1]}, come ${l[2]}` : l[1]);
  };
  return (
    <>
      <button type="button" className="pt-spell" onClick={() => pickLetter(LETTERS.find((l) => l[0] === at))} aria-label={`Ascolta: ${name}`}>
        <b className="pt-spell-l">{letter}</b>
        <span className="pt-spell-t">
          {name}
          <small>{line}</small>
        </span>
        <span className="pt-builder-say">
          <IconSpeaker size={20} />
        </span>
      </button>
      <div className="pt-letters" role="group" aria-label="Lettere">
        {LETTERS.map((l) => (
          <button
            key={l[0]}
            type="button"
            className={`pt-lt${VOWELS.includes(l[0]) ? ' v' : ''}${l[3] ? ' f' : ''}${l[0] === at ? ' on' : ''}`}
            onClick={() => pickLetter(l)}
            aria-label={`${l[0]}, ${l[1]}`}
          >
            {l[0]}
          </button>
        ))}
      </div>
    </>
  );
}

export function NumeriTopic({ id, onBack }) {
  const topic = TOPIC_BY_ID[id];
  useEffect(() => () => stopSpeech(), []);
  const body = {
    alfabeto: <Alphabet />,
    numeri: <NumberBuilder />,
    ordinali: <Building />,
    giorni: <Week />,
    mesi: <YearWheel />,
    stagioni: <SeasonCards />,
    colori: <Colours />,
    ore: <OreTopic />,
  }[id];
  return (
    <div className={`im-page pt pt-${id}`}>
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
const SPEAK_ID = 'numeri-parla';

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
    setMarks((m) => {
      const all = [...m, { kind: item.kind, ok, hints: hint }];
      if (all.length === round.length) markDone(SPEAK_ID, all.filter((x) => x.ok).length, all.length);
      return all;
    });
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
        <ToolTop title="Di’ i numeri" onBack={onBack}>
          <TriesChip id={SPEAK_ID} title="Di’ i numeri" onRestart={() => again(false)} />
        </ToolTop>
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
      <ToolTop title="Di’ i numeri" onBack={onBack}>
          <TriesChip id={SPEAK_ID} title="Di’ i numeri" onRestart={() => again(false)} />
        </ToolTop>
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
        <div className="pt-topics three">
          {TOPICS.map((t, i) =>
            t.mark === 'photos' ? (
              <button key={t.id} type="button" className="pt-topic photo" onClick={() => onGo(`ref-${t.id}`)}>
                <span className="pt-mosaic" aria-hidden="true">
                  {SEASONS.map((x) => (
                    <img key={x.it} src={img(`cards/${x.it}.webp`)} alt="" />
                  ))}
                </span>
                <b>{t.title}</b>
              </button>
            ) : (
              <button key={t.id} type="button" className="pt-topic" onClick={() => onGo(`ref-${t.id}`)}>
                <span className="pt-topic-mark" style={{ '--d': `${0.05 * i}s` }}>
                  <Mark mark={t.mark} live />
                </span>
                <b>{t.title}</b>
              </button>
            ),
          )}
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
