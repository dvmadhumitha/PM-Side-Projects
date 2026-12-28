/*
 * Costruisci (Parole tab): words, then phrases, then whole sentences.
 *
 *   CostruisciHub     the three stages as photo cards, under the exam and level
 *                     chosen at the start (shown, not changed here)
 *   CostruisciDrill   one stage: a round of items, right and wrong shown at
 *                     once, the reason only when wrong, the score at the end
 *                     with only the items to look at again, each with its tense
 *
 * The last stage asks for a sentence in a different way at each level
 * (Board 41): A1 build it, then choose it at another time; A2 build it, then
 * type it at another time; B1 type it from the English; B2 say it, or type it
 * where the phone cannot hear. Every answer names its tense.
 *
 * The content and the checks are in exams/costruisci.js.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { canListen, listen, speakLine, speechDeaf, stopSpeech } from '../app.js';
import {
  SITUATIONS,
  STAGES,
  STAGE_BY_ID,
  TENSE,
  checkSaid,
  checkTyped,
  doneId,
  gapOf,
  isRightOrder,
  phraseTiles,
  roundFor,
  sampleFor,
  sentenceChoices,
  sentenceParts,
  sentenceTiles,
  stagePhoto,
  wordChoices,
} from '../exams/costruisci.js';
import { bestNow, markDone, useDone } from '../exams/progress.js';
import { En } from '../shell/english.jsx';
import { IconCheck, IconClose, IconSpeaker } from '../shell/icons.jsx';
import ToolTop from '../shell/ToolTop.jsx';
import { Bars } from './Numeri.jsx';
import { TENSES, forWho } from './Tempi.jsx';
import TriesChip from './Tries.jsx';
import WhyChip from './Why.jsx';

const photo = (name) => `${import.meta.env.BASE_URL}img/scenes/${name}.webp`;
const say = (text) => {
  stopSpeech();
  speakLine(text);
};

// "sono andato/a" as the learner's own ending, in every text of an item.
const mine = (value) =>
  typeof value === 'string' ? forWho(value) : Array.isArray(value) ? value.map(mine) : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, mine(v)])) : value;

// The colours of Frasi · Tempi for its five tenses; the congiuntivo and the passive have their own.
const FAMILY = { ...Object.fromEntries(Object.entries(TENSES).map(([k, t]) => [k, t.color])), congiuntivo: '#9c3d66', passivo: '#5d6b62' };

/* ---------- the hub ---------- */

export function CostruisciHub({ exam, level, label, onOpen, onBack }) {
  const done = useDone();
  return (
    <div className="im-page pt cos">
      <ToolTop title="Costruisci" onBack={onBack}>
        <span className="cos-exam">{label}</span>
      </ToolTop>
      <div className="cos-stages">
        {STAGES.map((stage, i) => {
          // The line shows your best since the last fresh start, and nothing after one.
          const rec = bestNow(done[doneId(exam, level, stage.id)]);
          return (
            <button key={stage.id} type="button" className="cos-stage" onClick={() => onOpen(stage.id)}>
              <WholePhoto src={photo(stagePhoto(exam, stage.id))} />
              <span className="im-scrim" aria-hidden="true" />
              <span className="cos-num">{i + 1}</span>
              <span className="cos-stage-text">
                <b>{stage.title}</b>
                <span>{forWho(sampleFor(exam, level, stage.id))}</span>
                {rec && (
                  <span className="cos-line">
                    <i aria-hidden="true">
                      <i style={{ width: `${(rec.score / rec.max) * 100}%` }} />
                    </i>
                    <small>
                      {rec.score} su {rec.max}
                    </small>
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- one stage ---------- */

export function CostruisciDrill({ exam, level, stage, onBack, onForward }) {
  const info = STAGE_BY_ID[stage];
  const newRound = () => mine(roundFor(exam, level, stage));
  const [round, setRound] = useState(newRound);
  const [at, setAt] = useState(0);
  const [results, setResults] = useState([]); // { item, ok, miss: { it, tense } }
  const [ended, setEnded] = useState(false);
  useEffect(() => () => stopSpeech(), []);

  const item = round[at];
  // `miss` is what to look at again: the sentence of the step that went wrong.
  const record = (ok, miss = { it: item.it, tense: item.tense }) => {
    const next = [...results, { item, ok, miss }];
    setResults(next);
    if (next.length === round.length) markDone(doneId(exam, level, stage), next.filter((r) => r.ok).length, round.length);
  };
  const advance = () => {
    stopSpeech();
    if (at + 1 >= round.length) setEnded(true);
    else setAt(at + 1);
  };
  const again = () => {
    setRound(newRound());
    setAt(0);
    setResults([]);
    setEnded(false);
  };

  return (
    <div className={`im-page pt cos cos-${stage}`}>
      <ToolTop title={info.title} onBack={onBack}>
        <TriesChip id={doneId(exam, level, stage)} title={info.title} onRestart={onBack} />
      </ToolTop>
      <div className="pt-bar" aria-hidden="true">
        <i style={{ width: `${((ended ? round.length : results.length) / round.length) * 100}%` }} />
      </div>
      {ended ? (
        <End results={results} onAgain={again} onForward={onForward} />
      ) : stage === 'parole' ? (
        <WordStep key={at} item={item} onAnswer={record} onNext={advance} />
      ) : stage === 'frasi' ? (
        <TileStep key={at} item={item} kind="frasi" onAnswer={record} onNext={advance} />
      ) : (
        <SentenceStep key={at} item={item} onAnswer={record} onNext={advance} />
      )}
    </div>
  );
}

// The whole photo, never cropped: it sits on a blurred copy of itself that fills the frame.
function WholePhoto({ src }) {
  return (
    <>
      <img className="cos-photo-fill" src={src} alt="" aria-hidden="true" />
      <img className="cos-photo" src={src} alt="" />
    </>
  );
}

function Scene({ sit, children }) {
  const s = SITUATIONS[sit];
  return (
    <div className="cos-scene">
      <WholePhoto src={photo(s.photo)} />
      <span className="im-scrim" aria-hidden="true" />
      <span className="cos-scene-title">{s.title}</span>
      {children}
    </div>
  );
}

function Mark({ ok }) {
  return <span className={`cos-mark ${ok ? 'ok' : 'no'}`}>{ok ? <IconCheck size={16} /> : <IconClose size={16} />}</span>;
}

/* The tense of a sentence, named: "passato prossimo ho mandato, hanno
 * confermato", each name in the colour Frasi · Tempi gives it. Short on
 * purpose: press and hold translates it like any other text. */
function TenseLine({ tense, verbs = true }) {
  if (!tense || !tense.length) return null;
  return (
    <span className="cos-tense">
      {tense.map(([k, v], i) => (
        <span key={i}>
          {i > 0 && ' · '}
          <span style={{ color: FAMILY[TENSE[k][2]] }}>{TENSE[k][0]}</span>
          {verbs && v && <b> {v}</b>}
        </span>
      ))}
    </span>
  );
}

// A sentence with its verbs in bold.
function Verbs({ text, tense }) {
  const forms = (tense || []).flatMap(([, v]) => (v ? v.split(', ') : [])).sort((a, b) => b.length - a.length);
  if (!forms.length) return text;
  const escaped = forms.map((f) => f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  // Whole words only: «ha» is not the start of «hanno».
  const parts = text.split(new RegExp(`(?<!\\p{L})(${escaped.join('|')})(?!\\p{L})`, 'iu'));
  return parts.map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part));
}

/* Right, nearly, wrong, in as few words as possible: the mark says which.
 * Right names the tense; nearly names what to change, then the tense; wrong
 * gives the right sentence with its verbs in bold, then the tense. A missing
 * accent or a free choice is still right, with a word about it. Perché sits
 * at the end of the first row. */
const FIX_WORD = { extra: ['una parola di troppo', 'one word too many'], missing: ['manca una parola', 'a word is missing'] };

function Verdict({ check, tense, why }) {
  const { result, fixes, notes, model } = check;
  const fixLine = fixes
    .map(([mine, theirs, kind]) => (kind === 'extra' || kind === 'missing' ? `${FIX_WORD[kind][0]}: ${mine || theirs}` : `${mine} → ${theirs}`))
    .join(' · ');
  const noteLine = notes.map(([it]) => it).join(' · ');
  const noteEn = notes.map(([, en]) => en).join(' · ');
  return (
    <div className={`cos-verdict ${result}`}>
      <div className="cos-vrow">
        <Mark ok={result === 'right'} />
        <span className="cos-vmain">
          {result === 'wrong' ? (
            <span className="cos-model">
              <Verbs text={model} tense={tense} />
            </span>
          ) : result === 'near' ? (
            <span className="cos-vline">{fixLine}</span>
          ) : (
            <TenseLine tense={tense} />
          )}
        </span>
        {why}
      </div>
      {result === 'near' && <TenseLine tense={tense} />}
      {result === 'wrong' && <TenseLine tense={tense} verbs={false} />}
      {result === 'right' && fixLine && <p className="cos-vline">{fixLine}</p>}
      {noteLine && (
        <p className="cos-vnote">
          {noteLine}
          <En it={noteLine} en={noteEn} />
        </p>
      )}
    </div>
  );
}

/* parole: three forms, one right */
function WordStep({ item, onAnswer, onNext }) {
  const choices = useMemo(() => wordChoices(item), [item]);
  const [picked, setPicked] = useState(null);
  const pick = (c) => {
    if (picked) return;
    setPicked(c);
    onAnswer(c === item.it);
    say(item.it);
  };
  return (
    <>
      <Scene sit={item.sit}>
        {picked && (
          <button type="button" className="cos-say" onClick={() => say(item.it)} aria-label="Ascolta">
            <IconSpeaker size={20} />
          </button>
        )}
      </Scene>
      <En it={item.it} en={item.en} className="cos-en" />
      <div className="cos-options">
        {choices.map((c) => {
          const state = !picked ? '' : c === item.it ? 'right' : c === picked ? 'wrong' : 'faded';
          return (
            <button key={c} type="button" className={`cos-option ${state}`} onClick={() => pick(c)} disabled={Boolean(picked)}>
              <span>{c}</span>
              {state === 'right' && <Mark ok />}
              {state === 'wrong' && <Mark ok={false} />}
            </button>
          );
        })}
      </div>
      {picked && (
        <button type="button" className="pt-go" onClick={onNext}>
          Avanti
        </button>
      )}
    </>
  );
}

/* frasi and intere: tap the tiles in order */
// Where a dragged tile would land in the answer line: before the first placed tile whose
// centre is past the pointer, reading left to right, row by row.
function dropIndex(line, x, y) {
  const els = [...line.querySelectorAll('[data-tile]')];
  for (let i = 0; i < els.length; i += 1) {
    const r = els[i].getBoundingClientRect();
    if (y < r.top) return i;
    if (y <= r.bottom && x < r.left + r.width / 2) return i;
  }
  return els.length;
}

function inside(el, x, y) {
  const r = el.getBoundingClientRect();
  return x >= r.left - 16 && x <= r.right + 16 && y >= r.top - 24 && y <= r.bottom + 24;
}

const HOLD_MS = 220; // a finger lifts a tile after this long a press; a mouse lifts it as soon as it moves

// Tiles are tapped (from the bank: added at the end; in the line: taken back) or pressed and
// dragged: into the line at any place, around inside it, or out of it. While a tile is lifted
// it follows the finger and the line opens a gap where it would land.
function TileBoard({ item, kind, tiles, state, chosen, setChosen }) {
  const target = kind === 'frasi' ? item.it : sentenceParts(item).join(' ');
  const lineRef = useRef(null);
  const press = useRef(null);
  const [lift, setLift] = useState(null); // { t, placed, x, y, ox, oy, w, at }
  const open = state === 'ask';
  const liftedId = lift?.t.id;
  const used = new Set(chosen.map((t) => t.id));

  const chosenRef = useRef(chosen);
  chosenRef.current = chosen;

  // Ends a press however it ends: listeners off, timer off, nothing lifted.
  const end = () => {
    const p = press.current;
    if (!p) return null;
    clearTimeout(p.timer);
    p.off();
    press.current = null;
    setLift(null);
    return p;
  };
  useEffect(() => () => end(), []);

  const where = (x, y) => {
    const line = lineRef.current;
    return line && inside(line, x, y) ? dropIndex(line, x, y) : null;
  };

  const startLift = (p, x, y) => {
    p.live = true;
    p.at = where(x, y);
    navigator.vibrate?.(12);
    setLift({ t: p.t, x, y, ox: p.ox, oy: p.oy, w: p.w, at: p.at });
  };

  // The press is followed on the window, so it survives the tile leaving the line while lifted.
  const down = (e, t, placed) => {
    if (!open || e.button > 0 || press.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    const p = { t, placed, x0: e.clientX, y0: e.clientY, ox: e.clientX - r.left, oy: e.clientY - r.top, w: r.width, id: e.pointerId, live: false, at: null };
    const onMove = (ev) => {
      if (ev.pointerId !== p.id) return;
      if (!p.live) {
        if (Math.hypot(ev.clientX - p.x0, ev.clientY - p.y0) <= 6) return;
        if (ev.pointerType === 'mouse') startLift(p, ev.clientX, ev.clientY);
        else {
          // The finger moved before the hold: neither a drag nor a tap.
          p.cancelled = true;
          clearTimeout(p.timer);
          return;
        }
      }
      if (p.cancelled) return;
      ev.preventDefault();
      p.at = where(ev.clientX, ev.clientY);
      setLift((l) => l && { ...l, x: ev.clientX, y: ev.clientY, at: p.at });
    };
    const onUp = (ev) => {
      if (ev.pointerId !== p.id) return;
      end();
      if (p.cancelled) return;
      const now = chosenRef.current;
      if (!p.live) {
        setChosen(p.placed ? now.filter((c) => c.id !== p.t.id) : [...now, p.t]);
        return;
      }
      const rest = now.filter((c) => c.id !== p.t.id);
      if (p.at != null) setChosen([...rest.slice(0, p.at), p.t, ...rest.slice(p.at)]);
      else if (p.placed) setChosen(rest);
    };
    const onCancel = (ev) => ev.pointerId === p.id && end();
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    p.off = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };
    press.current = p;
    if (e.pointerType !== 'mouse') p.timer = setTimeout(() => press.current === p && !p.cancelled && startLift(p, p.x0, p.y0), HOLD_MS);
  };

  const handlers = (t, placed) =>
    open
      ? {
          onPointerDown: (e) => down(e, t, placed),
          onContextMenu: (e) => e.preventDefault(),
          // Keyboard: Enter or Space taps.
          onClick: (e) => {
            if (e.detail === 0) setChosen(placed ? chosen.filter((c) => c.id !== t.id) : [...chosen, t]);
          },
        }
      : {};

  // The line as it would read if the lifted tile were dropped now.
  const inLine = chosen.filter((c) => c.id !== liftedId);
  const parts = inLine.map((t) => ({ t }));
  if (lift && lift.at != null) parts.splice(Math.min(lift.at, parts.length), 0, { gap: true });

  return (
    <>
      <div ref={lineRef} className={`cos-line-answer ${state}${lift?.at != null ? ' over' : ''}`} aria-live="polite">
        {parts.length === 0 && <span className="cos-placeholder" aria-hidden="true" />}
        {parts.map((part) =>
          part.gap ? (
            <span key="gap" className="cos-tile cos-gap" style={{ width: lift.w }} aria-hidden="true" />
          ) : (
            <button
              key={part.t.id}
              type="button"
              data-tile={part.t.id}
              className={`cos-tile${part.t.solid ? ' solid' : ''}${state === 'wrong' && part.t.text === item.trap ? ' bad' : ''}`}
              {...handlers(part.t, true)}
            >
              {part.t.text}
            </button>
          ),
        )}
      </div>
      {state === 'wrong' && (
        <p className="cos-fix">
          <Mark ok={false} /> {target}
        </p>
      )}
      <div className="cos-tiles">
        {tiles.map((t) => {
          const out = used.has(t.id) || t.id === liftedId;
          return (
            <button
              key={t.id}
              type="button"
              className={`cos-tile${t.solid ? ' solid' : ''}${out ? ' used' : ''}`}
              disabled={used.has(t.id) || !open}
              {...(used.has(t.id) ? {} : handlers(t, false))}
            >
              {t.text}
            </button>
          );
        })}
      </div>
      {lift && (
        <span
          className={`cos-tile cos-float${lift.t.solid ? ' solid' : ''}`}
          style={{ left: lift.x - lift.ox, top: lift.y - lift.oy, width: lift.w }}
          aria-hidden="true"
        >
          {lift.t.text}
        </span>
      )}
    </>
  );
}

function TileStep({ item, kind, onAnswer, onNext, header }) {
  const tiles = useMemo(() => (kind === 'frasi' ? phraseTiles(item) : sentenceTiles(item)), [item, kind]);
  const need = tiles.length - 1; // every tile but the trap
  const [chosen, setChosen] = useState([]);
  const [state, setState] = useState('ask');
  const check = () => {
    const ok = isRightOrder(
      chosen.map((t) => t.text),
      item,
      kind,
    );
    setState(ok ? 'right' : 'wrong');
    onAnswer(ok, { it: item.it, tense: item.tense });
    say(item.it);
  };
  return (
    <>
      {header || (
        <Scene sit={item.sit}>
          <button type="button" className="cos-say" onClick={() => say(item.it)} aria-label="Ascolta">
            <IconSpeaker size={20} />
          </button>
        </Scene>
      )}
      <En it={item.it} en={item.en} className="cos-en" />
      <TileBoard item={item} kind={kind} tiles={tiles} state={state} chosen={chosen} setChosen={setChosen} />
      {state === 'ask' ? (
        <button type="button" className="pt-go" disabled={chosen.length !== need} onClick={check}>
          Controlla
        </button>
      ) : (
        <button type="button" className="pt-go" onClick={onNext}>
          Avanti
        </button>
      )}
    </>
  );
}

/* intere: one support less at each level */
function SentenceStep({ item, onAnswer, onNext }) {
  if (item.mode === 'choose-shift' || item.mode === 'type-shift') return <BuildThenMove item={item} onAnswer={onAnswer} onNext={onNext} />;
  const prompt = (
    <span className={`cos-ask cos-prompt${item.en.length > 64 ? ' long' : ''}`} lang="en">
      {item.en}
    </span>
  );
  const done = (ok) => onAnswer(ok, { it: item.it, tense: item.tense });
  if (item.mode === 'choose') return <ChooseStep sit={item.sit} prompt={prompt} target={item} onAnswer={done} onNext={onNext} />;
  if (item.mode === 'say') return <SayStep sit={item.sit} prompt={prompt} target={item} onAnswer={done} onNext={onNext} />;
  return <TypeStep sit={item.sit} prompt={prompt} target={item} onAnswer={done} onNext={onNext} />;
}

// A1-A2: build the sentence from tiles, then move it to another time (or person).
function BuildThenMove({ item, onAnswer, onNext }) {
  const [part, setPart] = useState('build'); // build, move
  const [built, setBuilt] = useState(null);
  const { shift } = item;

  if (part === 'build') {
    return <TileStep item={item} kind="intere" header={<Scene sit={item.sit} />} onAnswer={(ok) => setBuilt(ok)} onNext={() => setPart('move')} />;
  }
  const prompt = (
    <span className="cos-ask">
      <small className="cos-from">{item.it}</small>
      {shift.ask}
      <En it={shift.ask} en={shift.askEn} />
    </span>
  );
  // What to look at again: the sentence of the step that went wrong.
  const done = (ok) => onAnswer(Boolean(built) && ok, built ? { it: shift.it, tense: shift.tense } : { it: item.it, tense: item.tense });
  return item.mode === 'choose-shift' ? (
    <ChooseStep sit={item.sit} prompt={prompt} target={shift} onAnswer={done} onNext={onNext} />
  ) : (
    <TypeStep sit={item.sit} prompt={prompt} target={shift} onAnswer={done} onNext={onNext} />
  );
}

// Three sentences, one right. Where they differ in one place, the sentence
// is shown once with a gap and the choices are only the words that differ;
// once you pick, the gap takes the right words. Right and wrong show at once
// (green with a check, red with a cross, the rest faded), then the tense.
function ChooseStep({ sit, prompt, target, onAnswer, onNext }) {
  const choices = useMemo(() => sentenceChoices(target), [target]);
  const gap = useMemo(() => gapOf(choices), [choices]);
  const [picked, setPicked] = useState(null);
  const pick = (c) => {
    if (picked) return;
    setPicked(c);
    onAnswer(c === target.it);
    say(target.it);
  };
  const stateOf = (c) => (!picked ? '' : c === target.it ? 'right' : c === picked ? 'wrong' : 'faded');
  const marks = (state) => (state === 'right' ? <Mark ok /> : state === 'wrong' ? <Mark ok={false} /> : null);
  const next = picked && (
    <button type="button" className="pt-go" onClick={onNext}>
      Avanti
    </button>
  );

  if (gap) {
    const right = gap.spans[choices.indexOf(target.it)];
    return (
      <>
        <Scene sit={sit}>{prompt}</Scene>
        <p className="cos-cloze" lang="it">
          {gap.before}
          {gap.before && ' '}
          <span className={`cos-gap${picked ? ' on' : ''}`}>{picked ? right : '\u00a0'}</span>
          {gap.after && !/^[.?!]$/.test(gap.after) && ' '}
          {gap.after}
          {picked && <TenseLine tense={target.tense} verbs={false} />}
        </p>
        <div className="cos-picks">
          {choices.map((c, i) => {
            const state = stateOf(c);
            return (
              <button key={c} type="button" className={`cos-pick ${state}`} onClick={() => pick(c)} disabled={Boolean(picked)}>
                <span>{gap.spans[i]}</span>
                {marks(state)}
              </button>
            );
          })}
        </div>
        {next}
      </>
    );
  }
  return (
    <>
      <Scene sit={sit}>{prompt}</Scene>
      <div className="cos-options cos-long">
        {choices.map((c) => {
          const state = stateOf(c);
          return (
            <button key={c} type="button" className={`cos-option ${state}`} onClick={() => pick(c)} disabled={Boolean(picked)}>
              <span>
                {state === 'right' ? <Verbs text={c} tense={target.tense} /> : c}
                {state === 'right' && <TenseLine tense={target.tense} verbs={false} />}
              </span>
              {marks(state)}
            </button>
          );
        })}
      </div>
      {next}
    </>
  );
}

// Typed: what you wrote, then right, nearly or wrong, and the tense.
function TypeStep({ sit, prompt, target, onAnswer, onNext }) {
  const [typed, setTyped] = useState('');
  const [check, setCheck] = useState(null);
  const submit = (e) => {
    e.preventDefault();
    if (check || !typed.trim()) return;
    const result = checkTyped(typed, target);
    setCheck(result);
    onAnswer(result.result !== 'wrong');
    say(result.model);
  };
  return (
    <>
      <Scene sit={sit}>{prompt}</Scene>
      <form className="pt-answer cos-type" onSubmit={submit}>
        <textarea
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          readOnly={Boolean(check)}
          rows={2}
          aria-label={target.ask || target.en}
          lang="it"
          autoCapitalize="sentences"
          spellCheck={false}
          className={check ? check.result : ''}
        />
        {check && <Verdict check={check} tense={target.tense} why={<WhyChip sentence={check.model} english={target.en} />} />}
        {check ? (
          <button type="button" className="pt-go" onClick={onNext}>
            Avanti
          </button>
        ) : (
          <button type="submit" className="pt-go" disabled={!typed.trim()}>
            Controlla
          </button>
        )}
      </form>
    </>
  );
}

/* Said (B2): the microphone listens until you tap again, then the words it
 * heard are checked like typed ones. Scrivi types instead. Where the phone
 * hears nothing (Apple's engine in the home-screen app), it says so once and
 * the step becomes typed, as in Di' i numeri. */
function SayStep({ sit, prompt, target, onAnswer, onNext }) {
  const [deaf, setDeaf] = useState(() => !canListen());
  const [typing, setTyping] = useState(deaf);
  const [hearing, setHearing] = useState(false);
  const [said, setSaid] = useState('');
  const [typed, setTyped] = useState('');
  const [check, setCheck] = useState(null);
  const session = useRef(null);

  // Nothing may outlive the step: the microphone above all.
  useEffect(
    () => () => {
      if (session.current) session.current.stop();
      session.current = null;
      stopSpeech();
    },
    [],
  );

  const judge = (text, spoken) => {
    const result = spoken ? checkSaid(text, target) : checkTyped(text, target);
    setCheck(result);
    onAnswer(result.result !== 'wrong');
    say(result.model);
  };

  const hear = () => {
    if (hearing) return;
    setSaid('');
    setHearing(true);
    session.current = listen({
      lang: 'it-IT',
      onUpdate: (text) => setSaid(text),
      onEnd: (text) => {
        session.current = null;
        setHearing(false);
        // The watchdog in app.js gives up on phones that never hear a word.
        if (speechDeaf()) {
          setDeaf(true);
          setTyping(true);
          return;
        }
        if (text) {
          setSaid(text);
          judge(text, true);
        }
      },
    });
    if (session.current) session.current.start();
    else {
      setHearing(false);
      setDeaf(true);
      setTyping(true);
    }
  };
  // Tapping again stops listening; what was heard is checked when it ends.
  const stop = () => session.current && session.current.stop();

  const submit = (e) => {
    e.preventDefault();
    if (check || !typed.trim()) return;
    judge(typed, false);
  };

  if (check) {
    return (
      <>
        <Scene sit={sit}>{prompt}</Scene>
        <div className="pt-answer cos-type">
          <textarea value={typing ? typed : said} readOnly rows={2} lang="it" aria-label={target.en} className={check.result} />
          <Verdict check={check} tense={target.tense} why={<WhyChip sentence={check.model} english={target.en} />} />
          <button type="button" className="pt-go" onClick={onNext}>
            Avanti
          </button>
        </div>
      </>
    );
  }
  if (typing) {
    return (
      <>
        <Scene sit={sit}>{prompt}</Scene>
        <form className="pt-answer cos-type" onSubmit={submit}>
          {deaf && (
            <p className="sp-deaf">
              Non riesco a sentirti su questo telefono.
              <En it="Non riesco a sentirti su questo telefono." en="I can't hear you on this phone. Write it instead." />
            </p>
          )}
          <textarea
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            rows={2}
            aria-label={target.en}
            lang="it"
            autoCapitalize="sentences"
            spellCheck={false}
          />
          <button type="submit" className="pt-go" disabled={!typed.trim()}>
            Controlla
          </button>
        </form>
      </>
    );
  }
  return (
    <>
      <Scene sit={sit}>{prompt}</Scene>
      <div className="sp-mic cos-mic">
        <Bars on={hearing} />
        {said && <p className="sp-said">{said}</p>}
      </div>
      <div className="sp-after cos-say-after">
        <button type="button" className={`pt-go sp-go${hearing ? ' live' : ''}`} onClick={hearing ? stop : hear}>
          {hearing ? 'Ti ascolto…' : 'Parla'}
        </button>
        <button type="button" className="tr-again" onClick={() => setTyping(true)} disabled={hearing}>
          Scrivi
        </button>
      </div>
    </>
  );
}

/* the score, and only the items to look at again */
function End({ results, onAgain, onForward }) {
  const score = results.filter((r) => r.ok).length;
  const misses = results.filter((r) => !r.ok).slice(0, 3);
  return (
    <div className="pt-end cos-end">
      <p className="pt-score">
        <b>{score}</b> su {results.length}
      </p>
      <ul className="pt-misses">
        {misses.map((r, i) => (
          <li key={i}>
            <button type="button" onClick={() => say(r.miss.it)}>
              <b className="cos-miss">
                <Verbs text={r.miss.it} tense={r.miss.tense} />
                <TenseLine tense={r.miss.tense} verbs={false} />
              </b>
              <IconSpeaker size={18} />
            </button>
          </li>
        ))}
      </ul>
      <div className="cos-end-buttons">
        <button type="button" className="pt-go cos-second" onClick={onAgain}>
          Riprova
        </button>
        <button type="button" className="pt-go" onClick={onForward}>
          Avanti
        </button>
      </div>
    </div>
  );
}
