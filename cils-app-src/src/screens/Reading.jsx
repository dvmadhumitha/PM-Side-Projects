/*
 * Lettura · Pratica: the three reading exercises of the exam. Fill the gaps in
 * a short text, match each notice to its continuation, or read a text and
 * answer the questions. A text with questions opens as at the exam (the text,
 * then the questions, one open at a time); the other two are answered in full,
 * then checked. Every checked exercise is saved to the progress report.
 */
import { Fragment, useEffect, useRef, useState } from 'react';
import { At as recordAttempt } from '../app.js';
import exercises from '../data/reading-exercises.json';
import { ScoreLine } from '../shell/celebrate.jsx';
import { IconCheck, IconChevron, IconClose } from '../shell/icons.jsx';
import { examPace } from '../shell/timer.jsx';
import { takeOpenRequest } from '../shell/resume.js';
import ExamChoice from './ExamChoice.jsx';
import TaskScreen from './TaskScreen.jsx';

/*
 * The three exercise types, in exam order, under the app's own names.
 * `parts` is what there is to answer and `solution` is the right answer for
 * one part. Answers are kept by position, in the form the old screen used:
 * the chosen word (cloze), the chosen letter (match), the index of the chosen
 * option (comprehension).
 */
const TYPES = {
  cloze: {
    label: 'Fill the Gaps',
    unit: 'spazi',
    parts: (exercise) => exercise.blanks,
    solution: (exercise, i) => exercise.blanks[i].opts[exercise.blanks[i].a],
    Body: GapFill,
  },
  match: {
    label: 'Match',
    unit: 'avvisi',
    parts: (exercise) => exercise.notices,
    solution: (exercise, i) => exercise.ans[i],
    Body: NoticeMatch,
  },
  comprehension: {
    label: 'Read & Answer',
    unit: 'domande',
    parts: (exercise) => exercise.questions,
    solution: (exercise, i) => exercise.questions[i].a,
    // Opens in ExamChoice (see the list below), so it needs no body of its own.
  },
};


// One of the app's scene photos for each exercise.
const scene = (name) => `${import.meta.env.BASE_URL}img/scenes/${name}.webp`;
const PHOTO = {
  'cloze-lavoro': 'bar',
  'cloze-salute': 'medico',
  'cloze-corso': 'classe',
  'match-servizi': 'ufficio',
  'match-annunci': 'supermercato',
  'comp-lettera': 'soggiorno',
  'comp-articolo': 'persona',
  'comp-volantino': 'parco',
  'comp-italiano': 'cucina',
  'comp-prenotazione': 'camera',
  'comp-questura': 'ufficio',
  'comp-giornata': 'strada',
  'comp-weekend-viaggio': 'stazione',
  'comp-esame': 'classe',
  'comp-dentista': 'medico',
  'comp-condominio': 'soggiorno',
};
const photoFor = (exercise) => scene(PHOTO[exercise.id] || 'biblioteca');

// Not in the shared icon set: a chevron that points down, or up when open.
function Verdict({ right, children }) {
  return (
    <span className={`im-rd-verdict ${right ? 'im-rd-ok' : 'im-rd-no'}`}>
      {right ? <IconCheck size={18} /> : <IconClose size={18} />}
      <span>{right ? 'Corretto' : children}</span>
    </span>
  );
}

const menuClass = (checked, right) => `im-rd-select${checked ? (right ? ' im-rd-ok' : ' im-rd-no') : ''}`;

/* ---------- fill the gaps ---------- */

function GapFill({ exercise, answers, checked, isRight, onAnswer }) {
  // The text marks each gap as "(1)___". Every gap becomes a menu, in order.
  const pieces = exercise.text.split(/\(\d+\)___/);

  return (
    <>
      <div className="im-rd-card">
        <p className="im-rd-text im-rd-gapped">
          {pieces.map((piece, i) => (
            <Fragment key={i}>
              {piece}
              {i < exercise.blanks.length && (
                <label className="im-rd-gap">
                  <span className="im-rd-badge">
                    <span className="im-sr">Spazio </span>
                    {i + 1}
                  </span>
                  <select
                    className={menuClass(checked, isRight(i))}
                    value={answers[i] ?? ''}
                    disabled={checked}
                    onChange={(event) => onAnswer(i, event.target.value)}
                  >
                    <option value="">Scegli</option>
                    {exercise.blanks[i].opts.map((word) => (
                      <option key={word} value={word}>
                        {word}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </Fragment>
          ))}
        </p>
      </div>

      {checked && (
        <ul className="im-rd-results">
          {exercise.blanks.map((blank, i) => (
            <li key={i}>
              <b>Spazio {i + 1}</b>
              <Verdict right={isRight(i)}>
                Risposta corretta: <b>{blank.opts[blank.a]}</b>
              </Verdict>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/* ---------- match the notices ---------- */

function NoticeMatch({ exercise, answers, checked, isRight, onAnswer }) {
  const continuationText = (letter) => (exercise.options.find(([l]) => l === letter) || [])[1];

  return (
    <>
      <h2 className="im-overline im-rd-heading">Avvisi</h2>
      <div className="im-rd-group">
        {exercise.notices.map(([number, text], i) => {
          // A notice is a heading, a line break, then its body.
          const [heading, ...body] = text.split('\n');
          const correctLetter = exercise.ans[i];
          return (
            <div key={number} className="im-rd-notice">
              <div className="im-rd-lettered">
                <span className="im-rd-badge">{number}</span>
                <p className="im-rd-notice-text">
                  <b>{heading}</b>
                  {body.join('\n')}
                </p>
              </div>
              <label className="im-rd-pick">
                <span className="im-overline">
                  Continuazione<span className="im-sr"> dell’avviso {number}</span>
                </span>
                {/* The answer is the letter; the menu also shows the sentence, so there is no need to scroll down to read it. */}
                <select
                  className={menuClass(checked, isRight(i))}
                  value={answers[i] ?? ''}
                  disabled={checked}
                  onChange={(event) => onAnswer(i, event.target.value)}
                >
                  <option value="">Scegli</option>
                  {exercise.options.map(([letter, sentence]) => (
                    <option key={letter} value={letter}>
                      {letter} · {sentence}
                    </option>
                  ))}
                </select>
              </label>
              {checked && (
                <Verdict right={isRight(i)}>
                  <b>Risposta corretta: {correctLetter}</b> {continuationText(correctLetter)}
                </Verdict>
              )}
            </div>
          );
        })}
      </div>

      <h2 className="im-overline im-rd-heading">Continuazioni</h2>
      <ul className="im-rd-continuations">
        {exercise.options.map(([letter, sentence]) => (
          <li key={letter} className="im-rd-lettered">
            <span className="im-rd-badge">{letter}</span>
            <span>{sentence}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

// The text in a card that starts folded, so the first question stays close.
/* ---------- one exercise, full screen ---------- */

function ReadingTask({ exercise, onClose, onNext }) {
  const [answers, setAnswers] = useState({});
  const [checked, setChecked] = useState(false);
  const scoreRef = useRef(null);

  // Moving to another exercise starts from a clean slate.
  useEffect(() => {
    setAnswers({});
    setChecked(false);
  }, [exercise.id]);

  // The check button sits below the last answer: bring the score into view.
  useEffect(() => {
    if (checked && scoreRef.current) scoreRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [checked]);

  const type = TYPES[exercise.type];
  const parts = type.parts(exercise);
  const total = parts.length;
  const isRight = (i) => answers[i] === type.solution(exercise, i);
  // A menu put back on "Scegli" holds an empty string, which is not an answer.
  const allAnswered = parts.every((_, i) => answers[i] !== undefined && answers[i] !== '');
  const score = parts.filter((_, i) => isRight(i)).length;

  const answer = (i, value) => {
    if (!checked) setAnswers((a) => ({ ...a, [i]: value }));
  };

  // The original app never saved reading attempts, so "Lettura" stayed empty in
  // the progress report and the coach kept suggesting it. They are saved now,
  // the same way a listening attempt is.
  const check = () => {
    setChecked(true);
    recordAttempt({ section: 'lettura', taskId: exercise.id, score, max: total });
  };

  const footer = checked ? (
    <>
      <button
        type="button"
        className="im-btn secondary"
        onClick={() => {
          setAnswers({});
          setChecked(false);
        }}
      >
        Riprova
      </button>
      <button type="button" className="im-btn primary" onClick={onNext}>
        Avanti
      </button>
    </>
  ) : (
    <button type="button" className="im-btn primary" disabled={!allAnswered} onClick={check}>
      Controlla le risposte
    </button>
  );

  return (
    <TaskScreen
      photo={photoFor(exercise)}
      title={exercise.topic}
      context={exercise.intro}
      onClose={onClose}
      closeLabel="Tutti gli esercizi"
      footer={footer}
      timer={{ seconds: examPace('lettura', 'A2'), what: 'questo esercizio', resetKey: exercise.id, done: checked }}
    >
      {checked && <ScoreLine ref={scoreRef} className="im-rd-score" role="status" score={score} total={total} />}

      {/* Keyed so the folded text and the hide/show switch reset with each exercise, but not on "Riprova". */}
      <type.Body key={exercise.id} exercise={exercise} answers={answers} checked={checked} isRight={isRight} onAnswer={answer} />

    </TaskScreen>
  );
}

/* ---------- the list ---------- */

export default function Reading() {
  // Oggi's "Riprendi" can ask for one exercise: it opens as soon as the list shows.
  const [open, setOpen] = useState(() => {
    const index = takeOpenRequest(exercises);
    return index === -1 ? null : index;
  });
  const count = exercises.length;
  const current = open === null ? null : exercises[open];
  const next = () => setOpen((open + 1) % count);

  return (
    <>
      <ul className="im-rows">
        {exercises.map((exercise, i) => {
          const type = TYPES[exercise.type];
          return (
            <li key={exercise.id}>
              <button type="button" className="im-row" onClick={() => setOpen(i)}>
                <img className="im-row-thumb" src={photoFor(exercise)} alt="" loading="lazy" />
                <span className="im-row-text">
                  <b>{exercise.topic}</b>
                  <small>
                    {type.label} · {type.parts(exercise).length} {type.unit}
                  </small>
                </span>
                <span className="im-rd-chevron" aria-hidden="true">
                  <IconChevron size={20} />
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {/* A text with questions works as at the exam: the text and the questions side by side. */}
      {current && current.type === 'comprehension' && (
        <ExamChoice
          item={{ id: current.id, title: current.topic, text: current.text.split(/\n\s*\n/), questions: current.questions }}
          kind="lettura"
          photo={photoFor(current)}
          section="Lettura"
          resumeRoute="lettura"
          onClose={() => setOpen(null)}
          onNext={next}
          nextLabel="Avanti"
          timer={{ seconds: examPace('lettura', 'A2'), what: 'questo esercizio' }}
          onDone={(score, total) => recordAttempt({ section: 'lettura', taskId: current.id, score, max: total })}
        />
      )}
      {current && current.type !== 'comprehension' && (
        <ReadingTask exercise={current} onClose={() => setOpen(null)} onNext={next} />
      )}
    </>
  );
}
