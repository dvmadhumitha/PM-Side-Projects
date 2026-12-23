/*
 * Costruisci (Parole tab): words, then phrases, then whole sentences.
 *
 *   CostruisciHub     the three stages as photo cards, under the exam and level
 *                     chosen at the start (shown, not changed here)
 *   CostruisciDrill   one stage: a round of items, right and wrong shown at
 *                     once, the reason only when wrong, the score at the end
 *                     with only the items to look at again
 *
 * The content and the checks are in exams/costruisci.js.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { speakLine, stopSpeech } from '../app.js';
import {
  SITUATIONS,
  STAGES,
  STAGE_BY_ID,
  checkTyped,
  doneId,
  isRightOrder,
  phraseTiles,
  roundFor,
  sampleFor,
  sentenceParts,
  sentenceTiles,
  stagePhoto,
  wordChoices,
} from '../exams/costruisci.js';
import { markDone, useDone } from '../exams/progress.js';
import { En } from '../shell/english.jsx';
import { IconCheck, IconClose, IconSpeaker } from '../shell/icons.jsx';
import ToolTop from '../shell/ToolTop.jsx';
import TriesChip from './Tries.jsx';
import WhyChip from './Why.jsx';

const photo = (name) => `${import.meta.env.BASE_URL}img/scenes/${name}.webp`;
const say = (text) => {
  stopSpeech();
  speakLine(text);
};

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
          const rec = done[doneId(exam, level, stage.id)];
          return (
            <button key={stage.id} type="button" className="cos-stage" onClick={() => onOpen(stage.id)}>
              <WholePhoto src={photo(stagePhoto(exam, stage.id))} />
              <span className="im-scrim" aria-hidden="true" />
              <span className="cos-num">{i + 1}</span>
              <span className="cos-stage-text">
                <b>{stage.title}</b>
                <span>{sampleFor(exam, level, stage.id)}</span>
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
  const [round, setRound] = useState(() => roundFor(exam, level, stage));
  const [at, setAt] = useState(0);
  const [results, setResults] = useState([]); // { item, ok }
  const [ended, setEnded] = useState(false);
  useEffect(() => () => stopSpeech(), []);

  const item = round[at];
  const record = (ok) => {
    const next = [...results, { item, ok }];
    setResults(next);
    if (next.length === round.length) markDone(doneId(exam, level, stage), next.filter((r) => r.ok).length, round.length);
  };
  const advance = () => {
    stopSpeech();
    if (at + 1 >= round.length) setEnded(true);
    else setAt(at + 1);
  };
  const again = () => {
    setRound(roundFor(exam, level, stage));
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

/* Right, nearly, wrong. A missing accent or a free choice is still right, with
 * a word about it; "nearly" names what to change and leaves the rest alone. */
const FIX_WORD = { extra: ['una parola di troppo', 'one word too many'], missing: ['manca una parola', 'a word is missing'] };

function Verdict({ check }) {
  const { result, fixes, notes, model } = check;
  const fixLine = fixes
    .map(([mine, theirs, kind]) => (kind === 'extra' || kind === 'missing' ? `${FIX_WORD[kind][0]}: ${mine || theirs}` : `${mine} → ${theirs}`))
    .join(' · ');
  const noteLine = notes.map(([it]) => it).join(' · ');
  const noteEn = notes.map(([, en]) => en).join(' · ');

  if (result === 'wrong') {
    return (
      <p className="cos-fix wrong">
        <Mark ok={false} /> {model}
      </p>
    );
  }
  return (
    <div className={`cos-verdict ${result}`}>
      <p className="cos-fix">
        <Mark ok={result === 'right'} />
        <span className="cos-head">{result === 'right' ? 'Giusto' : 'Quasi'}</span>
      </p>
      {fixLine && <p className="cos-vline">{fixLine}</p>}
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
    onAnswer(ok);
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

/* intere: build it, then answer a question by typing it */
function SentenceStep({ item, onAnswer, onNext }) {
  const [part, setPart] = useState('build'); // build, type
  const [built, setBuilt] = useState(null);
  const [typed, setTyped] = useState('');
  const [check, setCheck] = useState(null);

  if (part === 'build') {
    return (
      <TileStep
        item={item}
        kind="intere"
        header={<Scene sit={item.sit} />}
        onAnswer={(ok) => setBuilt(ok)}
        onNext={() => setPart('type')}
      />
    );
  }

  const submit = (e) => {
    e.preventDefault();
    if (check || !typed.trim()) return;
    const result = checkTyped(typed, item);
    setCheck(result);
    onAnswer(Boolean(built) && result.result !== 'wrong');
    say(result.model);
  };
  return (
    <>
      <Scene sit={item.sit}>
        <span className="cos-ask">
          {item.ask}
          <En it={item.ask} en={item.askEn} />
        </span>
      </Scene>
      <form className="pt-answer cos-type" onSubmit={submit}>
        <textarea
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          readOnly={Boolean(check)}
          rows={2}
          aria-label={item.ask}
          lang="it"
          autoCapitalize="sentences"
          spellCheck={false}
          className={check ? check.result : ''}
        />
        {check && <Verdict check={check} />}
        {check && <WhyChip sentence={check.model} english={item.en} />}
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
            <button type="button" onClick={() => say(r.item.it)}>
              <b className="cos-miss">{r.item.it}</b>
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
