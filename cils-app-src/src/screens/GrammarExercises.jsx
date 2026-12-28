/*
 * Grammatica · Esercizi: pick a topic, then work through its sets of exercises
 * (choose the answer, fill the gaps, rewrite, match, find the error). Putting
 * words in order is Costruisci's, under Parole.
 * Choosing an answer goes one question at a time: right or wrong shows at once,
 * then Avanti, and the score at the end. A dot for each question shows how it
 * went; tap one, or ‹, to look at an answered question again, locked. The other
 * kinds are checked as a whole set. Answers are kept between visits under the
 * same keys (ge_<set id>_a), and each checked set is saved to the progress
 * report and to its attempts (set-<set id>).
 */
import { Fragment, useEffect, useRef, useState } from 'react';
import { fitClasses, screenOver, useFit } from '../shell/fit.js';
import { createPortal } from 'react-dom';
import {
  At as recordAttempt,
  N as usePersistentState,
  dn as countItems,
  gn as TYPE_DESCRIPTION,
  pn as topicGroups,
  un as topics,
} from '../app.js';
import { matchesModelAnswer } from '../lib/answers.js';
import { ScoreLine } from '../shell/celebrate.jsx';
import { En } from '../shell/english.jsx';
import { IconBack, IconCheck, IconChevron, IconClose } from '../shell/icons.jsx';
import { examPace, useTimerDone } from '../shell/timer.jsx';
import { markDone } from '../exams/progress.js';
import TriesChip from './Tries.jsx';
import TaskScreen from './TaskScreen.jsx';

const PHOTO = `${import.meta.env.BASE_URL}img/scenes/classe.webp`;

// Options this short sit side by side, as in the design; longer ones get a row each.
const SHORT_OPTION = 12;

// The app's own quick shuffle (endings to match).
const shuffled = (list) => [...list].sort(() => Math.random() - 0.5);

/* ---------- small building blocks ---------- */

// A sentence from the content, with each "___" drawn as a blank to fill.
function Sentence({ text }) {
  const parts = text.split(/_{2,}/);
  return parts.map((part, i) => (
    <Fragment key={i}>
      {part}
      {i < parts.length - 1 && <span className="im-gr-blank" role="img" aria-label="spazio da completare" />}
    </Fragment>
  ));
}

function Feedback({ ok, children }) {
  return (
    <p className={`im-gr-fb ${ok ? 'ok' : 'no'}`}>
      {ok ? <IconCheck size={18} /> : <IconClose size={18} />}
      <span>{children}</span>
    </p>
  );
}

// Why the right answer is right, shown once the set has been checked.
function Explanation({ children }) {
  if (!children) return null;
  return (
    <p className="im-gr-explain">
      <span className="im-overline">Spiegazione</span>
      {children}
    </p>
  );
}

/*
 * What every kind of exercise shares: the progress line, the instruction, the
 * score, and the buttons at the bottom of the screen.
 *
 * The buttons belong in the task screen's footer, which lives outside the
 * exercise. Each exercise is mounted afresh per set (its saved answers are tied
 * to the set id), while the task screen must stay mounted (it owns the "back"
 * step), so the exercise draws its buttons into the footer through a portal.
 */
function ExerciseFrame(props) {
  const { set, frame, answered, total, complete, checked, score, approximate, onCheck, onRetry, stepFooter, bar, looking, children } = props;
  const topRef = useRef(null);
  const scoreRef = useRef(null);
  useTimerDone(checked);

  // A new set in the same task screen starts at the top.
  useEffect(() => {
    const scroller = topRef.current && topRef.current.closest('.im-task-scroll');
    if (scroller) scroller.scrollTop = 0;
  }, []);

  // The check button is below the last question: bring the score into view.
  useEffect(() => {
    if (checked && scoreRef.current) scoreRef.current.scrollIntoView({ block: 'start' });
  }, [checked]);

  // Checking a set also saves its score to the progress report. The original
  // app never did, so "Grammatica" stayed empty there however much you practised.
  const check = () => {
    onCheck();
    recordAttempt({ section: 'grammatica', taskId: set.id, score, max: total });
    markDone(`set-${set.id}`, score, total);
  };

  const footer = checked && !looking ? (
    <>
      <button type="button" className="im-btn secondary" onClick={onRetry}>
        Riprova
      </button>
      <button type="button" className="im-btn primary" onClick={frame.onNext}>
        {frame.nextLabel}
      </button>
    </>
  ) : stepFooter ? (
    stepFooter(check)
  ) : (
    <button type="button" className="im-btn primary" disabled={!complete} onClick={check}>
      Controlla le risposte
    </button>
  );

  return (
    <>
      {bar ? (
        <div ref={topRef}>{bar}</div>
      ) : (
        <div
          ref={topRef}
          className="im-gr-progress"
          role="progressbar"
          aria-label="Risposte date"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={Math.min(answered, total)}
        >
          <div style={{ width: `${total ? (Math.min(answered, total) / total) * 100 : 0}%` }} />
        </div>
      )}
      {/* One question at a time needs no instruction: the blank and the answers say it. */}
      {!stepFooter && <p className="im-gr-instruction">{set.instruction}</p>}
      {checked && !looking && <ScoreLine ref={scoreRef} className="im-gr-score" score={score} total={total} approximate={approximate} />}
      {children}
      {frame.footerSlot && createPortal(footer, frame.footerSlot)}
    </>
  );
}

/* ---------- the six kinds of exercise ---------- */

// "mcq" (complete or answer a sentence) and "error" (pick the corrected sentence),
// one question at a time: the colours say right or wrong straight away, then Avanti.
// A dot for each question; an answered one can be opened again, locked.
function ChoiceExercise({ set, frame }) {
  const [answers, setAnswers] = usePersistentState(`ge_${set.id}_a`, {});
  const total = set.items.length;
  // Back on a set left half done: the first question without an answer.
  const firstOpen = () => {
    const open = set.items.findIndex((_, k) => answers[k] == null);
    return open === -1 ? total - 1 : open;
  };
  const [index, setIndex] = useState(firstOpen);
  const [checked, setChecked] = useState(false);
  const [look, setLook] = useState(null); // after the check: the question opened again
  const findError = set.type === 'error';
  const answered = Object.keys(answers).length;
  const score = set.items.filter((item, i) => answers[i] === item.a).length;
  const at = checked && look !== null ? look : index;
  const item = set.items[at];
  const chosen = answers[at];
  const done = chosen != null;
  const right = done && chosen === item.a;
  const last = at >= total - 1;
  const why = findError ? item.why : item.hint || item.explain;
  const mistakes = set.items.map((it, i) => ({ it, i })).filter(({ it, i }) => answers[i] !== it.a);
  const open = set.items.findIndex((_, k) => answers[k] == null);
  const furthest = open === -1 ? total - 1 : open;
  const looking = checked && look !== null;
  // Long answers or a long reason: the question gives way until it fits (round6.css).
  const box = useRef(null);
  const fit = useFit(box, screenOver, 4, [at, done, checked, look]);
  // The result lists every question to look at again that fits, never fewer than
  // three (the dots reach the rest); past three, the rows themselves get tighter.
  const list = useRef(null);
  const extra = Math.max(0, mistakes.length - 3);
  const listFit = useFit(list, screenOver, extra + 3, [checked, look, mistakes.length]);
  const shown = mistakes.slice(0, mistakes.length - Math.min(listFit, extra));

  const go = (i) => (checked ? setLook(i) : setIndex(i));
  const bar = (
    <div className="ls-steps" role="group" aria-label="Le domande">
      {set.items.map((it, i) => {
        const a = answers[i];
        let state = a == null ? (i === at && !(checked && look === null) ? ' now' : '') : a === it.a ? ' ok' : ' no';
        if (a != null && i === at && (looking || !checked)) state += ' look';
        const reachable = checked ? a != null : i <= furthest;
        return (
          <button
            key={i}
            type="button"
            className={`ls-step q${state}`}
            disabled={!reachable || (i === at && (looking || !checked))}
            onClick={() => go(i)}
            aria-label={`Domanda ${i + 1}`}
          />
        );
      })}
    </div>
  );

  const back = (
    <button type="button" className="fc3-arrow" disabled={at === 0} onClick={() => go(at - 1)} aria-label="Indietro">
      <IconBack size={24} />
    </button>
  );
  const ahead = (
    <button type="button" className="fc3-arrow" disabled={at >= total - 1 || answers[at + 1] == null} onClick={() => go(at + 1)} aria-label="Avanti">
      <IconChevron size={24} />
    </button>
  );
  const stepFooter = (check) => {
    if (looking) {
      return (
        <div className="fc3-nav ls-nav three">
          {back}
          <button type="button" className="fc3-know go" onClick={() => setLook(null)}>
            Risultato
          </button>
          {ahead}
        </div>
      );
    }
    if (index < furthest) {
      return (
        <div className="fc3-nav ls-nav three">
          {back}
          <button type="button" className="fc3-know go" onClick={() => setIndex(furthest)}>
            Riprendi
          </button>
          {ahead}
        </div>
      );
    }
    return (
      <div className="fc3-nav ls-nav">
        {back}
        {done && (
          <button type="button" className="fc3-know go" onClick={last ? check : () => setIndex(index + 1)}>
            {last ? 'Vedi il risultato' : 'Avanti'}
          </button>
        )}
      </div>
    );
  };

  return (
    <ExerciseFrame
      set={set}
      frame={frame}
      answered={answered}
      total={total}
      complete={answered >= total}
      checked={checked}
      looking={looking}
      score={score}
      bar={bar}
      stepFooter={stepFooter}
      onCheck={() => {
        setChecked(true);
        setLook(null);
      }}
      onRetry={() => {
        setAnswers({});
        setIndex(0);
        setLook(null);
        setChecked(false);
      }}
    >
      {checked && !looking ? (
        mistakes.length > 0 && (
          <ul className={`ls-misses im-gr-misses${fitClasses(Math.max(0, listFit - extra), 'gr-fit')}`} ref={list}>
            {shown.map(({ it, i }) => (
              <li key={i}>
                <button type="button" onClick={() => setLook(i)}>
                  <span className="t">
                    {findError ? it.wrong : <Sentence text={it.q} />}
                    <small>
                      <b className="ok">{it.opts[it.a]}</b>
                      {answers[i] != null && <s>{it.opts[answers[i]]}</s>}
                    </small>
                  </span>
                  <IconChevron size={18} />
                </button>
              </li>
            ))}
          </ul>
        )
      ) : (
        <fieldset key={at} className={`im-question im-gr-question im-gr-one${fitClasses(fit, 'gr-fit')}`} ref={box}>
          <legend>
            <span className="im-gr-prompt">
              {findError && (
                <span className="im-gr-flag">
                  <IconClose size={16} /> Frase sbagliata
                </span>
              )}
              {/* The pictures are drawings kept in the content file itself. */}
              {item.visual && <span className="im-gr-visual" dangerouslySetInnerHTML={{ __html: item.visual }} />}
              {findError ? item.wrong : <Sentence text={item.q} />}
            </span>
            <En it={findError ? item.wrong : item.q.replace(/_{2,}/g, '…')} />
          </legend>
          <div className={`im-gr-options${item.opts.every((option) => option.length <= SHORT_OPTION) ? ' two' : ''}`}>
            {item.opts.map((option, oi) => {
              let state = '';
              if (done && oi === item.a) state = ' correct';
              else if (done && chosen === oi) state = ' wrong';
              else if (done) state = ' faded';
              return (
                <button
                  key={oi}
                  type="button"
                  className={`im-option${state}`}
                  aria-pressed={chosen === oi}
                  disabled={done}
                  onClick={() => setAnswers((a) => ({ ...a, [at]: oi }))}
                >
                  <span>{option}</span>
                  {done && oi === item.a && <IconCheck size={20} />}
                  {done && chosen === oi && oi !== item.a && <IconClose size={20} />}
                  {done && oi === item.a && <span className="im-sr">Risposta corretta</span>}
                  {done && chosen === oi && oi !== item.a && <span className="im-sr">La tua risposta, sbagliata</span>}
                </button>
              );
            })}
          </div>
          {/* Why, only when the answer was wrong: the colours already say which one is right. */}
          {done && !right && why && <p className="im-gr-why">{why}</p>}
        </fieldset>
      )}
    </ExerciseFrame>
  );
}

// "cloze": a text with gaps. Either every gap has its own choices, or all gaps share a word bank.
function ClozeExercise({ set, frame }) {
  const ownChoices = Array.isArray(set.blanks);
  const total = ownChoices ? set.blanks.length : set.ans.length;
  const [values, setValues] = usePersistentState(`ge_${set.id}_a`, () => Array(total).fill(''));
  const [checked, setChecked] = useState(false);

  const pieces = ownChoices ? set.text.split(/\(\d+\)___/) : set.parts;
  const choicesFor = (i) => (ownChoices ? set.blanks[i].opts : set.bank);
  const answerFor = (i) => (ownChoices ? set.blanks[i].opts[set.blanks[i].a] : set.ans[i]);
  const isRight = (i) =>
    ownChoices ? values[i] === answerFor(i) : values[i]?.trim().toLowerCase() === set.ans[i].toLowerCase();
  const score = Array.from({ length: total }, (_, i) => isRight(i)).filter(Boolean).length;

  const fill = (i, value) => {
    const next = [...values];
    next[i] = value;
    setValues(next);
  };

  return (
    <ExerciseFrame
      set={set}
      frame={frame}
      answered={values.filter((value) => value !== '').length}
      total={total}
      complete={values.every((value) => value !== '')}
      checked={checked}
      score={score}
      onCheck={() => setChecked(true)}
      onRetry={() => {
        setValues(Array(total).fill(''));
        setChecked(false);
      }}
    >
      {!ownChoices && (
        <p className="im-gr-bank">
          <span className="im-overline">Parole</span>
          {set.bank.map((word) => (
            <span key={word} className="im-gr-chip">
              {word}
            </span>
          ))}
        </p>
      )}
      <p className="im-gr-text">
        {pieces.map((piece, i) => (
          <Fragment key={i}>
            {piece}
            {i < total && (
              <label className={`im-gr-gap${checked ? (isRight(i) ? ' correct' : ' wrong') : ''}`}>
                <span className="im-gr-gap-n">
                  <span className="im-sr">Spazio </span>
                  {i + 1}
                </span>
                <select value={values[i] || ''} disabled={checked} onChange={(e) => fill(i, e.target.value)}>
                  <option value="">…</option>
                  {choicesFor(i).map((choice) => (
                    <option key={choice} value={choice}>
                      {choice}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </Fragment>
        ))}
      </p>
      {checked && (
        <ul className="im-gr-results">
          {Array.from({ length: total }, (_, i) => (
            <li key={i}>
              <Feedback ok={isRight(i)}>
                Spazio {i + 1}:{' '}
                {isRight(i) ? (
                  'corretto'
                ) : (
                  <>
                    la risposta giusta è <b>{answerFor(i)}</b>
                  </>
                )}
              </Feedback>
              <Explanation>{ownChoices ? set.blanks[i].explain : set.explains && set.explains[i]}</Explanation>
            </li>
          ))}
        </ul>
      )}
    </ExerciseFrame>
  );
}

// "transform": rewrite a sentence by typing it.
function TransformExercise({ set, frame }) {
  const total = set.items.length;
  const [values, setValues] = usePersistentState(`ge_${set.id}_a`, () => Array(total).fill(''));
  const [checked, setChecked] = useState(false);
  const [hintsOpen, setHintsOpen] = useState({});

  const isRight = (i) => matchesModelAnswer(values[i], set.items[i].a);
  const score = set.items.filter((_, i) => isRight(i)).length;

  return (
    <ExerciseFrame
      set={set}
      frame={frame}
      answered={values.filter((value) => value.trim() !== '').length}
      total={total}
      complete={!values.some((value) => value.trim() === '')}
      checked={checked}
      score={score}
      onCheck={() => setChecked(true)}
      onRetry={() => {
        setValues(Array(total).fill(''));
        setChecked(false);
        setHintsOpen({});
      }}
    >
      {set.items.map((item, i) => {
        const fieldId = `im-gr-${set.id}-${i}`;
        const right = checked && isRight(i);
        return (
          <div key={i} className="im-gr-item">
            <label htmlFor={fieldId}>
              <span className="im-overline">
                Frase {i + 1} di {total}
              </span>
              <span className="im-question-text">
                <Sentence text={item.q} />
              </span>
            </label>
            <input
              id={fieldId}
              type="text"
              className={`im-gr-input${checked ? (right ? ' correct' : ' wrong') : ''}`}
              value={values[i] || ''}
              disabled={checked}
              onChange={(e) => {
                const next = [...values];
                next[i] = e.target.value;
                setValues(next);
              }}
              placeholder="Scrivi la risposta"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
            />
            {!checked && (
              <button
                type="button"
                className="im-linkbtn"
                aria-expanded={Boolean(hintsOpen[i])}
                onClick={() => setHintsOpen((open) => ({ ...open, [i]: !open[i] }))}
              >
                {hintsOpen[i] ? 'Nascondi il suggerimento' : 'Mostra il suggerimento'}
              </button>
            )}
            {!checked && hintsOpen[i] && <p className="im-note im-gr-hint">{item.hint}</p>}
            {checked && (
              <Feedback ok={right}>
                {right ? (
                  'Corretto!'
                ) : (
                  <>
                    Risposta suggerita: <b>{item.a}</b>
                  </>
                )}
                {!right && <span className="im-gr-fb-more">{item.hint}</span>}
              </Feedback>
            )}
            {checked && <Explanation>{item.explain}</Explanation>}
          </div>
        );
      })}
    </ExerciseFrame>
  );
}

// "match": give every beginning its ending. One beginning is open at a time; the list below shows them all.
function MatchExercise({ set, frame }) {
  const total = set.pairs.length;
  // The endings are shuffled once per visit, as before.
  const [endings] = useState(() => shuffled(set.pairs.map((pair) => pair[1])));
  const [picks, setPicks] = usePersistentState(`ge_${set.id}_a`, {});
  const [checked, setChecked] = useState(false);
  const [active, setActive] = useState(() => Math.max(0, set.pairs.findIndex((_, i) => !picks[i])));

  const isRight = (i) => picks[i] === set.pairs[i][1];
  const score = set.pairs.filter((_, i) => isRight(i)).length;
  const answered = Object.keys(picks).length;

  const choose = (ending) => {
    const next = { ...picks, [active]: ending };
    setPicks(next);
    // Go on to the next beginning that still has no ending, if there is one.
    const open = set.pairs.map((_, i) => (active + 1 + i) % total).find((i) => !next[i]);
    if (open !== undefined) setActive(open);
  };

  // Which other beginning already uses this ending, so it is not given twice by accident.
  const usedBy = (ending) => set.pairs.findIndex((_, i) => i !== active && picks[i] === ending);

  return (
    <ExerciseFrame
      set={set}
      frame={frame}
      answered={answered}
      total={total}
      complete={answered >= total}
      checked={checked}
      score={score}
      onCheck={() => setChecked(true)}
      onRetry={() => {
        setPicks({});
        setChecked(false);
        setActive(0);
      }}
    >
      {!checked && (
        <fieldset className="im-question im-gr-question">
          <legend>
            <span className="im-overline">
              Frase {active + 1} di {total}
            </span>
            <span className="im-question-text" aria-live="polite">
              {set.pairs[active][0]}
            </span>
          </legend>
          {endings.map((ending, i) => {
            const isChosen = picks[active] === ending;
            const other = usedBy(ending);
            return (
              <button
                key={i}
                type="button"
                className={`im-option${isChosen ? ' chosen' : ''}`}
                aria-pressed={isChosen}
                onClick={() => choose(ending)}
              >
                <span>{ending}</span>
                {other !== -1 && <small className="im-gr-used">frase {other + 1}</small>}
              </button>
            );
          })}
        </fieldset>
      )}
      <ol className="im-gr-match" aria-label="Le tue coppie">
        {set.pairs.map((pair, i) => {
          const right = checked && isRight(i);
          const state = checked ? (right ? ' correct' : ' wrong') : i === active ? ' on' : '';
          return (
            <li key={i}>
              <button
                type="button"
                className={`im-gr-pair${state}`}
                aria-pressed={checked ? undefined : i === active}
                disabled={checked}
                onClick={() => setActive(i)}
              >
                <span className="im-gr-pair-n">{i + 1}</span>
                <span className="im-gr-pair-text">
                  <b>{pair[0]}</b>
                  {picks[i] ? (
                    <span>{picks[i]}</span>
                  ) : (
                    <span className="empty">
                      Da abbinare
                    </span>
                  )}
                </span>
                {checked && (right ? <IconCheck size={20} /> : <IconClose size={20} />)}
                {checked && <span className="im-sr">{right ? 'Corretto' : 'Sbagliato'}</span>}
              </button>
              {checked && !right && (
                <Feedback ok={false}>
                  Risposta giusta: <b>{pair[1]}</b>
                </Feedback>
              )}
              {checked && <Explanation>{set.explains && set.explains[i]}</Explanation>}
            </li>
          );
        })}
      </ol>
    </ExerciseFrame>
  );
}

const EXERCISE = {
  mcq: ChoiceExercise,
  error: ChoiceExercise,
  cloze: ClozeExercise,
  transform: TransformExercise,
  match: MatchExercise,
};

/* ---------- one topic, full screen ---------- */

// Also used by Grammatica's cards (screens/Grammar.jsx), with the card's photo.
export function TopicTask({ entry, setIndex, onSelectSet, next, onOpenTopic, onClose, photo = PHOTO }) {
  const [footerSlot, setFooterSlot] = useState(null);
  // "Ricomincia da capo" from the attempts: the set's saved answers go too.
  const [round, setRound] = useState(0);
  const set = entry.sets[setIndex] || entry.sets[0];
  const isLastSet = setIndex >= entry.sets.length - 1;
  const Exercise = EXERCISE[set.type];

  // After a checked set: on to the topic's next set, then on to the next topic.
  const frame = {
    footerSlot,
    nextLabel: isLastSet ? (next ? 'Prossimo tema' : 'Fine') : 'Prossima serie',
    onNext: isLastSet ? () => (next ? onOpenTopic(next.topic) : window.history.back()) : () => onSelectSet(setIndex + 1),
  };

  return (
    <TaskScreen
      photo={photo}
      title={entry.topic}
      onClose={onClose}
      closeLabel="Tutti gli esercizi"
      aside={
        <TriesChip
          key={set.id}
          id={`set-${set.id}`}
          title={entry.topic}
          onRestart={() => {
            try {
              localStorage.removeItem(`ge_${set.id}_a`);
            } catch {
              /* nothing saved to clear */
            }
            setRound((r) => r + 1);
          }}
        />
      }
      footer={<div className="im-gr-footer" ref={setFooterSlot} />}
      timer={{
        seconds: examPace('strutture', null, countItems(set)),
        what: `questi ${countItems(set)} esercizi`,
        resetKey: set.id,
      }}
    >
      {/* Keyed by set: each set has its own saved answers. */}
      {Exercise && <Exercise key={`${set.id}-${round}`} set={set} frame={frame} />}

    </TaskScreen>
  );
}

/* ---------- the list of topics ---------- */

export default function GrammarExercises() {
  // The open topic and which of its sets is showing; a topic always opens on its first set.
  const [open, setOpen] = useState(null);
  const entry = open ? topics.find((item) => item.topic === open.topic) : null;
  const openTopic = (topic) => setOpen({ topic, set: 0 });
  const position = entry ? topics.indexOf(entry) : -1;

  return (
    <>
      {topicGroups.map((group) => (
        <section key={group.label} className="im-gr-group">
          <div className="im-gr-group-head">
            <h2 className="im-overline">{group.label}</h2>
          </div>
          <ul className="im-gr-list">
            {group.items.map((item) => {
              const count = item.sets.reduce((sum, set) => sum + countItems(set), 0);
              const kinds = item.sets
                .map((set) => TYPE_DESCRIPTION[set.type])
                .filter((kind, i, all) => all.indexOf(kind) === i)
                .join(' · ');
              return (
                <li key={item.topic}>
                  <button type="button" className="im-gr-topic" onClick={() => openTopic(item.topic)}>
                    <span className="im-gr-topic-text">
                      <b>{item.topic}</b>
                      <small>{kinds}</small>
                    </span>
                    <span className="im-gr-topic-count">{count} esercizi</span>
                    <IconChevron size={18} />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {entry && (
        <TopicTask
          entry={entry}
          setIndex={open.set}
          onSelectSet={(set) => setOpen({ topic: entry.topic, set })}
          // The next topic follows the order of the content file and wraps around, as before.
          next={topics[(position + 1) % topics.length]}
          onOpenTopic={openTopic}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  );
}
