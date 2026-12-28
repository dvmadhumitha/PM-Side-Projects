/*
 * Grammatica's step-by-step lessons, and Basi's Prezzi (data/lessons.json):
 * short cards that start from the very beginning, one idea each, with a
 * picture to hold on to. Straight after a card comes one question on it
 * ("Prova"), and at the end a short check of up to five.
 *
 * The bar at the top has a dash for every card and a dot for every question,
 * green or red once answered. Tap one, or ‹, to look at it again: an answered
 * question opens as it was, locked; Riprendi goes back to where you were.
 * Every question counts in the score, which is saved with the attempts.
 *
 * Everything follows the exam and level chosen at the start:
 *   - a card, a row of a table or a question marked with a higher `level` waits;
 *   - examples and questions tied to a situation (`sit`, as in costruisci.json)
 *     show only for the exams that practise it, the exam's own ones first.
 *
 * Text in the data: [[key|text]] bold in a colour (see COLORS), **text** bold in
 * the lesson's colour, *text* italic, ~~text~~ struck through.
 */
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { speakLine, stopSpeech } from '../app.js';
import { COLORS, LESSONS, pickExamples, plain, reached, stepsFor, TOKEN } from '../exams/lessons.js';
import { markDone } from '../exams/progress.js';
import { useEnglish } from '../shell/english.jsx';
import { IconBack, IconCheck, IconChevron, IconClose, IconSpeaker } from '../shell/icons.jsx';
import TaskScreen from './TaskScreen.jsx';
import TriesChip from './Tries.jsx';
import { cardOver, screenOver, useFit } from '../shell/fit.js';

export { LESSONS };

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

/* A line from the past to now, with the finished moments ticked off. */
function TimelineBlock({ block, k }) {
  const color = colorOf(block.key || k);
  return (
    <div className="ls-line" aria-hidden="true">
      <span className="ls-line-bar" />
      {block.points.map(([x, label]) => (
        <Fragment key={label}>
          <span className="ls-line-lab" style={{ left: `${x}%`, color }}>
            {label}
          </span>
          <span className="ls-line-dot" style={{ left: `${x}%`, background: color }}>
            <IconCheck size={14} />
          </span>
        </Fragment>
      ))}
      <span className="ls-line-now" />
      <span className="ls-line-nowl">{block.now}</span>
    </div>
  );
}

/* The door: verbs that walk through it take essere, the rest avere. */
function DoorBlock({ block, k }) {
  const color = colorOf(block.key || k);
  return (
    <div className="ls-door">
      <svg width="104" height="132" viewBox="0 0 118 150" aria-hidden="true">
        <rect x="14" y="8" width="70" height="136" rx="4" fill="#fbede6" stroke={color} strokeWidth="3" />
        <path d="M14 8 L52 20 L52 150 L14 144 Z" fill="#c9603a" stroke="#8a3a22" strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx="44" cy="84" r="3" fill="#fbede6" />
        <path d="M58 78 H108 M96 66 L108 78 L96 90" fill="none" stroke="#1c2b23" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="0" y="144" width="118" height="5" rx="2" fill="#d9d2c1" />
      </svg>
      <div>
        <p className="ls-door-in">
          <b style={{ color }}>{block.in[0]}</b>
          {block.in[1]}
        </p>
        <p className="ls-door-out">
          <b>{block.out[0]}</b>
          {block.out[1]}
        </p>
      </div>
    </div>
  );
}

function Person({ two }) {
  const one = (x) => (
    <Fragment key={x}>
      <circle cx={x} cy="9" r="5.5" fill="currentColor" />
      <path d={`M${x - 9} 27c0-6 4-10 9-10s9 4 9 10`} fill="currentColor" />
    </Fragment>
  );
  return (
    <svg width="32" height="30" viewBox="0 0 32 30" aria-hidden="true">
      {two ? [one(10), one(22)] : one(14)}
    </svg>
  );
}

/* Who did it decides the ending: andato, andata, andati, andate. */
function AgreeBlock({ block, k }) {
  const color = colorOf(block.key || k);
  return (
    <>
      <div className="ls-agree">
        {block.items.map(([n, who, stem, end]) => (
          <button key={who} type="button" onClick={() => say(`${who} ${stem}${end}`)}>
            <Person two={n > 1} />
            <small>{who}</small>
            <span>
              {stem}
              <b style={{ color }}>{end}</b>
            </span>
          </button>
        ))}
      </div>
      {block.note && (
        <p className="ls-row" style={{ color }}>
          <Rich text={block.note} k={k} />
        </p>
      )}
    </>
  );
}

/* A price tag: the euros green, the comma, the cents orange. */
function TagBlock({ block }) {
  return (
    <div className="ls-tagwrap">
      <div className={`ls-price${block.small ? ' sm' : ''}`}>
        <small>€</small>
        <span className="e">{block.euro}</span>
        <span>,</span>
        <span className="c">{block.cents}</span>
      </div>
      {block.labels && (
        <div className="ls-under">
          <span className="e">{block.euro} euro</span>
          <span className="c">{block.cents} centesimi</span>
        </div>
      )}
    </div>
  );
}

const COIN = {
  '1€': { size: 52, outer: '#d9dcd8', inner: '#e5c25a' },
  '2€': { size: 52, outer: '#e5c25a', inner: '#d9dcd8' },
  '1c': { size: 40, outer: '#c98a54' },
  '50c': { size: 46, outer: '#e5c25a' },
};

function Coin({ face }) {
  if (face.endsWith('€') && !COIN[face]) {
    // a banknote
    return (
      <svg width="74" height="48" viewBox="0 0 74 48" aria-hidden="true">
        <rect x="1" y="1" width="72" height="46" rx="6" fill="#f2a65a" stroke="#00000022" strokeWidth="1.5" />
        <rect x="7" y="7" width="60" height="34" rx="4" fill="none" stroke="#ffffff99" strokeWidth="1.5" />
        <text x="37" y="31" textAnchor="middle" fontWeight="800" fontSize="17" fill="#5a2e0c">
          {face.replace('€', ' €')}
        </text>
      </svg>
    );
  }
  const c = COIN[face] || COIN['1c'];
  const r = c.size / 2;
  return (
    <svg width={c.size} height={c.size} viewBox={`0 0 ${c.size} ${c.size}`} aria-hidden="true">
      <circle cx={r} cy={r} r={r - 1.5} fill={c.outer} stroke="#00000022" strokeWidth="1.5" />
      {c.inner && <circle cx={r} cy={r} r={r - 9} fill={c.inner} />}
      <text x={r} y={r + 6} textAnchor="middle" fontWeight="800" fontSize={Math.round(c.size * 0.3)} fill="#3b2f12">
        {face}
      </text>
    </svg>
  );
}

/* Euro never changes; centesimo does. */
function CoinsBlock({ block }) {
  return (
    <div className="ls-coins">
      {[block.top, block.bottom].map((row, r) => (
        <div key={r} className={`ls-coin-row${r ? ' low' : ''}`}>
          {row.map(([face, label]) => (
            <button key={face} type="button" className="ls-coin" onClick={() => say(label)}>
              <Coin face={face} />
              <span>
                <Rich text={label} k="eur" />
              </span>
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

/* The receipt and what is said at the till. */
function TillBlock({ block, k }) {
  return (
    <div className="ls-till">
      <div className="ls-receipt" aria-hidden="true">
        {block.items.map(([what, price]) => (
          <p key={what}>
            <span>{what}</span>
            <span>{price}</span>
          </p>
        ))}
        <p className="tot">
          <span>TOTALE</span>
          <span>{block.total}</span>
        </p>
      </div>
      <div className="ls-bubbles">
        <button type="button" className="ls-bubble" onClick={() => say(block.ask)}>
          <small>{block.me}</small>
          {block.ask}
        </button>
        <button type="button" className="ls-bubble them" onClick={() => say(block.answerSay || block.answer)}>
          <small>{block.them}</small>
          <Rich text={block.answer} k={k} />
        </button>
      </div>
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
        <div className={`ls-pairs${block.cols === 2 ? ' two' : ''}`}>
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
    case 'timeline':
      return <TimelineBlock block={block} k={k} />;
    case 'door':
      return <DoorBlock block={block} k={k} />;
    case 'agree':
      return <AgreeBlock block={block} k={k} />;
    case 'tag':
      return <TagBlock block={block} />;
    case 'say':
      return (
        <div className="ls-say-row">
          {block.parts.map(([text, kind], i) => (
            <span key={i} className={`ls-word ${kind || ''}`}>
              {text}
            </span>
          ))}
        </div>
      );
    case 'coins':
      return <CoinsBlock block={block} />;
    case 'build':
      return (
        <div className="ls-build">
          <p className="ls-build-n">
            {block.show[0]}
            <b>{block.show[1]}</b>
            {block.show[2]}
          </p>
          <div className="ls-say-row">
            {block.parts.map((part, i) => (
              <Fragment key={part}>
                {i > 0 && <span className="ls-word and">+</span>}
                <span className="ls-word e">{part}</span>
              </Fragment>
            ))}
          </div>
          <p className="ls-build-r">
            <Rich text={block.result} k={k} />
          </p>
        </div>
      );
    case 'till':
      return <TillBlock block={block} k={k} />;
    case 'map':
      return <MapBlock level={level} />;
    default:
      return null;
  }
}

function LessonCard({ card, k, exam, level }) {
  const [showEn] = useEnglish();
  const ex = pickExamples(card.ex || [], exam);
  const ref = useRef(null);
  const fit = useFit(ref, cardOver, 5, [showEn]);
  const fits = [...Array(fit).keys()].map((i) => ` fit-${i + 1}`).join('');
  return (
    <div className={`gr-rule ls-card${fits}`} ref={ref}>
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
              <button type="button" className="ls-say" onClick={() => say(e.say || e.it)} aria-label="Ascolta">
                <IconSpeaker size={18} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ---------- the steps: a dash for each card, a dot for each question ---------- */

const rightOf = (q) => q.options[0];
const isQuestion = (step) => step.kind !== 'card';

function StepsBar({ steps, answers, at, view, onJump }) {
  return (
    <div className="ls-steps" role="group" aria-label="I passi della lezione">
      {steps.map((step, i) => {
        const q = isQuestion(step);
        const a = answers[i];
        let state = '';
        if (q && a != null) state = a === rightOf(step.q) ? ' ok' : ' no';
        else if (i === view) state = ' now';
        else if (!q && i < at) state = ' seen';
        if (q && a != null && i === view) state += ' look';
        const first = step.kind === 'check' && steps[i - 1] && steps[i - 1].kind !== 'check';
        return (
          <Fragment key={i}>
            {first && <span className="ls-steps-gap" aria-hidden="true" />}
            <button
              type="button"
              className={`ls-step ${q ? 'q' : 'c'}${state}`}
              disabled={i > at || i === view}
              onClick={() => onJump(i)}
              aria-label={q ? `Domanda ${i + 1}` : `Scheda ${i + 1}`}
              aria-current={i === view ? 'step' : undefined}
            />
          </Fragment>
        );
      })}
    </div>
  );
}

// The question with its blank; once answered, the blank holds the right words.
function Gap({ q, answered, k }) {
  const [before, after] = q.q.split('___');
  return (
    <p className="ls-q">
      {before}
      <span className={`ls-gap${answered ? ' on' : ''}`} style={answered ? undefined : { borderColor: colorOf(k) }}>
        {answered ? rightOf(q) : '\u00a0'}
      </span>
      {after}
    </p>
  );
}

// One question: pick, see right and wrong at once, and why when it was wrong.
// An answered question shows as it was, and nothing can change it.
function Question({ step, k, picked, onPick }) {
  const [showEn] = useEnglish();
  const { q, options } = step;
  const answered = picked != null;
  const ref = useRef(null);
  const fit = useFit(ref, screenOver, 3, [showEn, answered]);
  const fits = [...Array(fit).keys()].map((i) => ` fit-${i + 1}`).join('');
  return (
    <div className={`ls-check${fits}`} ref={ref}>
      <Gap q={q} answered={answered} k={k} />
      {showEn && <small className="im-en-line ls-q-en">{q.en}</small>}
      <div className="cos-options">
        {options.map((option) => {
          const state = !answered ? '' : option === rightOf(q) ? 'right' : option === picked ? 'wrong' : 'faded';
          return (
            <button key={option} type="button" className={`cos-option ${state}`} disabled={answered} onClick={() => onPick(option)}>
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
      {answered && picked !== rightOf(q) && (
        <p className="ls-why">
          <Rich text={q.why} k={k} />
          {showEn && q.whyEn && <small className="im-en-line">{q.whyEn}</small>}
        </p>
      )}
    </div>
  );
}

// The sentence with the right words in it, for the list at the end.
function Filled({ q }) {
  const [before, after] = q.q.split('___');
  return (
    <>
      {before}
      <b>{rightOf(q)}</b>
      {after}
    </>
  );
}

/* ---------- the lesson ---------- */

const fill = (q) => q.q.replace('___', rightOf(q));

// `onPractice`, when the topic has exercises of its own: where the last button goes.
export default function LessonTask({ lessonId, from = 0, title, exam, level, onPractice, onClose }) {
  const lesson = LESSONS[lessonId];
  const [round, setRound] = useState(0);
  const plan = useMemo(() => (lesson ? stepsFor(lesson, exam, level, { from: round ? 0 : from }) : { steps: [], start: 0 }), [lesson, exam, level, from, round]);
  const { steps, start } = plan;
  const [answers, setAnswers] = useState({});
  const [at, setAt] = useState(start); // the furthest step reached
  const [view, setView] = useState(start); // the step on the screen
  const saved = useRef(false);
  useEffect(() => () => stopSpeech(), []);
  const end = steps.length;
  const counted = steps.map((s, i) => ({ s, i })).filter(({ s, i }) => isQuestion(s) && (i >= start || answers[i] != null));
  const right = counted.filter(({ s, i }) => answers[i] === rightOf(s.q)).length;
  const misses = counted.filter(({ s, i }) => answers[i] != null && answers[i] !== rightOf(s.q));
  // The end lists every question to look at again that fits, never fewer than three:
  // the dots reach the rest.
  const list = useRef(null);
  const cut = useFit(list, screenOver, Math.max(0, misses.length - 3), [view === end, misses.length]);
  if (!lesson || !steps.length) return null;

  const k = lesson.key;
  const step = steps[view];

  const go = (i) => {
    stopSpeech();
    setView(i);
  };
  const next = () => {
    const n = view + 1;
    if (n === end && !saved.current) {
      saved.current = true;
      markDone(`lesson-${lessonId}`, right, counted.length);
    }
    setAt(Math.max(at, n));
    go(n);
  };
  const again = () => {
    stopSpeech();
    saved.current = false;
    setRound((r) => r + 1);
    setAnswers({});
    setAt(0);
    setView(0);
  };
  const pick = (option) => {
    if (answers[view] != null) return;
    setAnswers((all) => ({ ...all, [view]: option }));
    if (option === rightOf(step.q)) {
      stopSpeech();
      speakLine(step.q.say || fill(step.q));
    }
  };

  const back = (
    <button type="button" className="fc3-arrow" disabled={view === 0} onClick={() => go(view - 1)} aria-label="Indietro">
      <IconBack size={24} />
    </button>
  );
  let footer;
  if (view === end) {
    footer = (
      <div className="ls-end-go">
        <button type="button" className="pt-go cos-second" onClick={again}>
          Riprova
        </button>
        <button type="button" className="pt-go" onClick={() => (onPractice ? onPractice() : onClose())}>
          {onPractice ? 'Esercitati' : 'Fine'}
        </button>
      </div>
    );
  } else if (view < at) {
    footer = (
      <div className="fc3-nav ls-nav three">
        {back}
        <button type="button" className="fc3-know go" onClick={() => go(at)}>
          Riprendi
        </button>
        <button type="button" className="fc3-arrow" onClick={() => go(view + 1)} aria-label="Avanti">
          <IconChevron size={24} />
        </button>
      </div>
    );
  } else {
    const nextIsTry = steps[view + 1] && steps[view + 1].kind === 'try';
    const ready = !isQuestion(step) || answers[view] != null;
    footer = (
      <div className="fc3-nav ls-nav">
        {back}
        {ready && (
          <button type="button" className="fc3-know go" onClick={next}>
            {!isQuestion(step) && nextIsTry ? 'Prova' : 'Avanti'}
          </button>
        )}
      </div>
    );
  }

  return (
    <TaskScreen
      title={title}
      titleEn={lesson.en}
      strip={false}
      onClose={onClose}
      closeLabel="Torna alla lista"
      aside={<TriesChip id={`lesson-${lessonId}`} title={title} onRestart={again} />}
      footer={footer}
    >
      <StepsBar steps={steps} answers={answers} at={at} view={view} onJump={go} />
      {view === end ? (
        <div className="ls-end">
          <p className="ls-score">
            {right} <span>su {counted.length}</span>
          </p>
          {misses.length > 0 && (
            <ul className="ls-misses" ref={list}>
              {misses.slice(0, misses.length - cut).map(({ s, i }) => (
                <li key={i}>
                  <button type="button" onClick={() => go(i)}>
                    <span className="t">
                      <Filled q={s.q} />
                      <small>
                        <s>{answers[i]}</s>
                      </small>
                    </span>
                    <IconChevron size={18} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : isQuestion(step) ? (
        <Question key={`${round}-${view}`} step={step} k={k} picked={answers[view]} onPick={pick} />
      ) : (
        <LessonCard key={`${round}-${view}`} card={step.card} k={k} exam={exam} level={level} />
      )}
    </TaskScreen>
  );
}
