/*
 * Grammatica's step-by-step lessons (data/lessons.json): a few short cards that
 * start from the very beginning, one idea each, with a picture to hold on to;
 * then a short check, one question at a time.
 *
 * Everything follows the exam and level chosen at the start:
 *   - a card, a row of a table or a question marked with a higher `level` waits;
 *   - examples and questions tied to a situation (`sit`, as in costruisci.json)
 *     show only for the exams that practise it, the exam's own ones first.
 *
 * Text in the data: [[key|text]] bold in a colour (see COLORS), **text** bold in
 * the lesson's colour, *text* italic, ~~text~~ struck through.
 */
import { Fragment, useMemo, useState } from 'react';
import { speakLine, stopSpeech } from '../app.js';
import { shuffle } from '../exams/costruisci.js';
import { cardsFor, COLORS, LESSONS, pickExamples, plain, questionsFor, reached, TOKEN } from '../exams/lessons.js';

export { LESSONS };
import { markDone } from '../exams/progress.js';
import { useEnglish } from '../shell/english.jsx';
import { IconBack, IconCheck, IconChevron, IconClose, IconSpeaker } from '../shell/icons.jsx';
import TaskScreen from './TaskScreen.jsx';

const colorOf = (key) => COLORS[key] || '#1e6b4f';

const ICONS = {
  clock: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </>
  ),
  live: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7" />
    </>
  ),
  rewind: (
    <>
      <path d="M1 4v6h6" />
      <path d="M3.5 15a9 9 0 1 0 2.1-9.4L1 10" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </>
  ),
  knob: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 4v5" />
    </>
  ),
  cloud: <path d="M18 10h-1.3A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z" />,
  hand: (
    <>
      <path d="M18 11V6a2 2 0 0 0-4 0v5M14 10V4a2 2 0 0 0-4 0v6M10 10.5V6a2 2 0 0 0-4 0v8" />
      <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-6-2.4l-3.6-3.6a2 2 0 0 1 2.8-2.8L7 15" />
    </>
  ),
  camera: (
    <>
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
      <circle cx="12" cy="13" r="4" />
    </>
  ),
  video: (
    <>
      <rect x="2" y="6" width="14" height="12" rx="2" />
      <path d="M22 8l-6 4 6 4z" />
    </>
  ),
  door: (
    <>
      <path d="M3 21h18M6 21V3h12v18" />
      <circle cx="14.5" cy="12" r="1" />
    </>
  ),
  book: <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5" />,
  check: <path d="M20 6L9 17l-5-5" />,
  link: (
    <>
      <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" />
      <path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
    </>
  ),
  mirror: (
    <>
      <rect x="5" y="2" width="14" height="20" rx="7" />
      <path d="M9 7l3-2M9 11l6-4" />
    </>
  ),
  pin: (
    <>
      <path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  count: <path d="M4 9h16M4 15h16M10 3L8 21M16 3l-2 18" />,
};

function Icon({ name, size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name] || ICONS.check}
    </svg>
  );
}

/* ---------- text ---------- */

export function Rich({ text, k }) {
  const out = [];
  let last = 0;
  let n = 0;
  for (const m of text.matchAll(TOKEN)) {
    if (m.index > last) out.push(<Fragment key={n++}>{text.slice(last, m.index)}</Fragment>);
    if (m[1]) out.push(<b key={n++} style={{ color: colorOf(m[1]) }}>{m[2]}</b>);
    else if (m[3]) out.push(<b key={n++} style={{ color: colorOf(k) }}>{m[3]}</b>);
    else if (m[4]) out.push(<s key={n++}>{m[4]}</s>);
    else out.push(<i key={n++}>{m[5]}</i>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(<Fragment key={n++}>{text.slice(last)}</Fragment>);
  return out;
}

// "parl|ato": the second part in the colour.
const Split = ({ text, k }) => {
  const [a, b] = text.split('|');
  return b === undefined ? <Rich text={a} k={k} /> : <>{a}<b style={{ color: colorOf(k) }}>{b}</b></>;
};

const say = (text) => {
  stopSpeech();
  speakLine(plain(text));
};

/* ---------- the cards ---------- */

function MapBlock({ level }) {
  // Where each tense sits on the line, and how sure each mood is.
  const dots = [
    { x: 10, k: 'trap', w: 'avevo fatto', level: 'B1' },
    { x: 30, k: 'imp', w: 'facevo', band: true, row: 1, level: 'A2' },
    { x: 34, k: 'pp', w: 'ho fatto' },
    { x: 56, k: 'pres', w: 'faccio' },
    { x: 68, k: 'ger', w: 'sto facendo', row: 1, level: 'A2' },
    { x: 89, k: 'fut', w: 'farò', level: 'A2' },
  ];
  return (
    <div className="ls-map" aria-hidden="true">
      <span className="ls-map-when start">prima</span>
      <span className="ls-map-when mid">adesso</span>
      <span className="ls-map-when end">dopo</span>
      <span className="ls-map-line" />
      {dots
        .filter((d) => reached(d.level, level))
        .map((d) => (
          <Fragment key={d.k}>
            <span className={d.band ? 'ls-map-band' : 'ls-map-dot'} style={{ left: `${d.x}%`, background: colorOf(d.k) }} />
            <span className={`ls-map-w${d.row ? ' low' : ''}`} style={{ left: `${d.x}%`, color: colorOf(d.k) }}>
              {d.w}
            </span>
          </Fragment>
        ))}
    </div>
  );
}

function Block({ block, k, level }) {
  const [showEn] = useEnglish();
  switch (block.type) {
    case 'join':
      return (
        <div className="ls-join">
          {block.parts.map(([text, key], i) => (
            <Fragment key={i}>
              {i > 0 && <span className="ls-op">+</span>}
              <span className="ls-chip" style={key ? { color: colorOf(key), borderColor: colorOf(key) } : undefined}>
                <Split text={text} k={key || k} />
              </span>
            </Fragment>
          ))}
          <span className="ls-op">→</span>
          <span className="ls-chip ls-result" style={{ borderColor: colorOf(k) }}>
            <Rich text={block.result} k={k} />
          </span>
        </div>
      );
    case 'row':
      return (
        <p className="ls-row" style={block.key ? { color: colorOf(block.key) } : undefined}>
          {block.text}
        </p>
      );
    case 'analogy':
      return (
        <div className="ls-analogy" style={{ borderColor: colorOf(k) }}>
          <span className="ls-analogy-i" style={{ background: colorOf(k) }}>
            <Icon name={block.icon} />
          </span>
          <p>
            <Rich text={block.it} k={k} />
            {showEn && block.en && <small className="im-en-line">{block.en}</small>}
          </p>
        </div>
      );
    case 'pairs':
      return (
        <div className="ls-pairs">
          {block.rows
            .filter((row) => reached(row[2], level))
            .map(([left, right]) => (
              <button key={left} type="button" className="ls-pair" onClick={() => say(right)}>
                <span>{left}</span>
                <span className="ls-op">→</span>
                <b>
                  <Rich text={right} k={block.p} />
                </b>
              </button>
            ))}
        </div>
      );
    case 'meanings':
      return (
        <div className="ls-means">
          {block.rows
            .filter((row) => reached(row.level, level))
            .map((row) => (
              <div key={row.w} className="ls-mean">
                <span className="ls-tag" style={{ background: colorOf(row.p) }}>
                  {row.w}
                </span>
                <span style={{ color: colorOf(row.p) }}>{row.en}</span>
              </div>
            ))}
        </div>
      );
    case 'shape':
      return (
        <div className="ls-means">
          {block.rows.map((row) => (
            <div key={row.p} className="ls-shape">
              <span className="ls-tag" style={{ background: colorOf(row.p) }}>
                {row.p}
              </span>
              <span className="ls-op">→</span>
              <b style={{ color: colorOf(row.p) }}>{row.to}</b>
              <span className="ls-shape-w">
                {row.words.map((w) => {
                  const [head, tail] = w.split('|');
                  return (
                    <span key={w}>
                      <b style={{ color: colorOf(row.p) }}>{head}</b>
                      {tail}
                    </span>
                  );
                })}
              </span>
            </div>
          ))}
        </div>
      );
    case 'table': {
      const cols = block.head.map((h, i) => ({ h, i })).filter((c) => reached(block.colLevels && block.colLevels[c.i], level));
      const rows = block.rows.filter((row) => reached(row.level, level));
      return (
        <table className="ls-table">
          <thead>
            <tr>
              <th />
              {cols.map((c) => (
                <th key={c.h}>{c.h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.p}>
                <th>
                  <span className="ls-tag" style={{ background: colorOf(row.p) }}>
                    {row.p}
                  </span>
                </th>
                {cols.map((c) => (
                  <td key={c.h}>
                    <button type="button" onClick={() => say(row.cells[c.i])}>
                      {row.cells[c.i]}
                    </button>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      );
    }
    case 'table3':
      return (
        <table className="ls-table ls-table3">
          <thead>
            <tr>
              <th />
              {block.head.map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {block.rows.map(([who, ...cells]) => (
              <tr key={who}>
                <th>{who}</th>
                {cells.map((c) => (
                  <td key={c}>
                    <Split text={c} k={k} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      );
    case 'compare':
      return (
        <div className="ls-compare">
          {block.items.map((item) => (
            <div key={item.label} className="ls-panel" style={{ borderColor: colorOf(item.key) }}>
              <b style={{ color: colorOf(item.key) }}>
                <Icon name={item.icon} size={16} /> {item.label}
              </b>
              {item.what && <small>{item.what}</small>}
              <p>
                <Rich text={item.it} k={item.key} />
              </p>
            </div>
          ))}
        </div>
      );
    case 'grid':
      return (
        <div className="ls-grid">
          {block.items.map(([label, value]) => (
            <div key={label}>
              <small>{label}</small>
              <b style={{ color: colorOf(block.key) }}>{value}</b>
            </div>
          ))}
        </div>
      );
    case 'strike':
      return (
        <div className="ls-strike">
          {block.lines.map((line) => (
            <p key={line}>
              <Rich text={line} k={k} />
            </p>
          ))}
        </div>
      );
    case 'map':
      return <MapBlock level={level} />;
    default:
      return null;
  }
}

function LessonCard({ card, k, exam, level }) {
  const [showEn] = useEnglish();
  const ex = pickExamples(card.ex || [], exam);
  return (
    <div className="gr-rule ls-card">
      <h2>{card.h}</h2>
      {showEn && <small className="im-en-line ls-h-en">{card.en}</small>}
      {card.sub && (
        <p className="ls-sub">
          <Rich text={card.sub} k={k} />
          {showEn && card.subEn && <small className="im-en-line">{card.subEn}</small>}
        </p>
      )}
      {card.blocks.map((block, i) => (
        <Block key={i} block={block} k={k} level={level} />
      ))}
      {ex.length > 0 && (
        <ul className="ls-ex">
          {ex.map((e) => (
            <li key={e.it}>
              <span>
                <Rich text={e.it} k={k} />
                {showEn && <small className="im-en-line">{e.en}</small>}
              </span>
              <button type="button" className="ls-say" onClick={() => say(e.it)} aria-label="Ascolta">
                <IconSpeaker size={18} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ---------- the check: one question at a time ---------- */

function Check({ lesson, k, questions, onRetry, onDone }) {
  const [showEn] = useEnglish();
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);
  const [misses, setMisses] = useState([]);
  const [finished, setFinished] = useState(false);
  const q = questions[i];
  const options = useMemo(() => (q ? shuffle(q.options) : []), [q]);
  const right = q && q.options[0];

  if (finished) {
    const score = questions.length - misses.length;
    return (
      <div className="ls-end">
        <p className="ls-score">
          {score} <span>su {questions.length}</span>
        </p>
        {misses.length > 0 && (
          <ul className="ls-ex ls-misses">
            {misses.slice(0, 3).map((m) => {
              const full = m.q.replace('___', m.options[0]);
              return (
                <li key={m.q}>
                  <span>{full}</span>
                  <button type="button" className="ls-say" onClick={() => say(full)} aria-label="Ascolta">
                    <IconSpeaker size={18} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <div className="ls-end-go">
          <button type="button" className="pt-go cos-second" onClick={onRetry}>
            Riprova
          </button>
          <button type="button" className="pt-go" onClick={onDone}>
            Avanti
          </button>
        </div>
      </div>
    );
  }

  const pick = (option) => {
    if (picked) return;
    setPicked(option);
    if (option === right) say(q.q.replace('___', right));
    else setMisses((all) => [...all, q]);
  };
  const next = () => {
    if (i + 1 < questions.length) {
      setI(i + 1);
      setPicked(null);
    } else {
      const score = questions.length - misses.length;
      markDone(`lesson-${lesson}`, score, questions.length);
      setFinished(true);
    }
  };
  const [before, after] = q.q.split('___');
  return (
    <div className="ls-check">
      <div className="im-fc-bar gr-rule-bar" aria-hidden="true">
        <div style={{ width: `${((i + (picked ? 1 : 0)) / questions.length) * 100}%` }} />
      </div>
      <p className="ls-q">
        {before}
        <span className="ls-gap" style={{ borderColor: colorOf(k), color: picked ? colorOf(k) : undefined }}>
          {picked ? right : '\u00a0'}
        </span>
        {after}
      </p>
      {showEn && <small className="im-en-line">{q.en}</small>}
      <div className="cos-options">
        {options.map((option) => {
          const state = !picked ? '' : option === right ? 'right' : option === picked ? 'wrong' : 'faded';
          return (
            <button key={option} type="button" className={`cos-option ${state}`} disabled={Boolean(picked)} onClick={() => pick(option)}>
              <span>{option}</span>
              {state === 'right' && (
                <span className="cos-mark ok">
                  <IconCheck size={16} />
                </span>
              )}
              {state === 'wrong' && (
                <span className="cos-mark no">
                  <IconClose size={16} />
                </span>
              )}
            </button>
          );
        })}
      </div>
      {picked && picked !== right && <p className="ls-why">{q.why}</p>}
      {picked && (
        <button type="button" className="pt-go" onClick={next}>
          Avanti
        </button>
      )}
    </div>
  );
}

/* ---------- the lesson: cards, then the check ---------- */

// `onPractice`, when the topic has exercises of its own: where Avanti goes after the check.
export default function LessonTask({ lessonId, from = 0, title, exam, level, onPractice, onClose }) {
  const lesson = LESSONS[lessonId];
  const cards = lesson ? cardsFor(lesson, level) : [];
  const [index, setIndex] = useState(Math.min(from, Math.max(0, cards.length - 1)));
  const [checking, setChecking] = useState(false);
  const [round, setRound] = useState(0);
  const questions = useMemo(() => (lesson ? shuffle(questionsFor(lesson, exam, level)).slice(0, 5) : []), [lesson, exam, level, round]);
  if (!lesson || !cards.length) return null;
  const card = cards[index];
  const k = lesson.key;
  const practise = () => (questions.length ? setChecking(true) : onPractice ? onPractice() : onClose());

  if (checking) {
    return (
      <TaskScreen title={title} titleEn={lesson.en} strip={false} onClose={onClose} closeLabel="Torna alla lista">
        <Check
          key={round}
          lesson={lessonId}
          k={k}
          questions={questions}
          onRetry={() => setRound((r) => r + 1)}
          onDone={() => (onPractice ? onPractice() : onClose())}
        />
      </TaskScreen>
    );
  }
  return (
    <TaskScreen
      title={title}
      titleEn={lesson.en}
      strip={false}
      onClose={onClose}
      closeLabel="Torna alla lista"
      footer={
        <div className="fc3-nav gr-rule-nav">
          <button type="button" className="fc3-arrow" disabled={index === 0} onClick={() => setIndex(index - 1)} aria-label="Scheda precedente">
            <IconBack size={24} />
          </button>
          <button type="button" className="fc3-know go" onClick={practise}>
            Esercitati
          </button>
          <button
            type="button"
            className="fc3-arrow"
            disabled={index >= cards.length - 1}
            onClick={() => setIndex(index + 1)}
            aria-label="Scheda successiva"
          >
            <IconChevron size={24} />
          </button>
        </div>
      }
    >
      {cards.length > 1 && (
        <div className="im-fc-bar gr-rule-bar" aria-hidden="true">
          <div style={{ width: `${((index + 1) / cards.length) * 100}%` }} />
        </div>
      )}
      <LessonCard key={`${lessonId}-${index}`} card={card} k={k} exam={exam} level={level} />
    </TaskScreen>
  );
}
