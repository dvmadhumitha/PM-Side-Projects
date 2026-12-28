/*
 * Grammatica, in three steps that each fit the screen:
 *   1. three segments (Verbi, Parole, Frasi), each with three photo cards;
 *   2. a card: its photo, then a short list of topics and translations;
 *   3. a topic: its rule as a few short cards (optional, ‹ › to browse),
 *      then the exercises one question at a time; or a translation set,
 *      one sentence at a time.
 * The rule, the exercises and the translation open as layers over the card,
 * so the phone's back button steps back through them. The rings and the
 * progress lines show the best score so far on each part of a topic (its
 * lesson's questions and each exercise set), averaged: since the last
 * "ricomincia da capo" where there was one, and counting what the progress
 * report remembers from before attempts were kept.
 * What goes where: data/grammar-map.js; the rules: data/grammar-rules.json.
 */
import { Fragment, useMemo, useState } from 'react';
import { Pt as attemptsFor, dn as countItems, un as legacyTopics, N as usePersistentState } from '../app.js';
import { GRAMMAR_SEGMENTS } from '../data/grammar-map.js';
import RULES from '../data/grammar-rules.json';
import translationSets from '../data/translation-sets.json';
import { En, EnToggle, useEnglish } from '../shell/english.jsx';
import { IconBack, IconChevron } from '../shell/icons.jsx';
import { TopicTask } from './GrammarExercises.jsx';
import LessonTask from './Lesson.jsx';
import { LESSONS, reached, stepsFor } from '../exams/lessons.js';
import { bestNow, shareOf, useDone } from '../exams/progress.js';
import TaskScreen from './TaskScreen.jsx';
import TranslationTask from './Traduci.jsx';

const scene = (name) => `${import.meta.env.BASE_URL}img/scenes/${name}.webp`;
const SET_BY_ID = Object.fromEntries(legacyTopics.flatMap((topic) => topic.sets).map((set) => [set.id, set]));
const TRANSLATION_BY_ID = Object.fromEntries(translationSets.map((set) => [set.id, set]));

// The best score so far for every grammar exercise and translation set (0 to 1).
function bestScores() {
  const best = {};
  for (const attempt of attemptsFor('A2')) {
    if (attempt.section !== 'grammatica' || !attempt.taskId || !attempt.max) continue;
    const ratio = Math.min(1, attempt.score / attempt.max);
    if (!(best[attempt.taskId] >= ratio)) best[attempt.taskId] = ratio;
  }
  return best;
}

const average = (values) => (values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : 0);

// One exercise set's best (0 to 1): from its attempts, and, until it is
// started again from nothing, from the progress report kept before them.
const setShare = (done, best, id) => {
  const rec = done[`set-${id}`];
  const now = shareOf(bestNow(rec));
  return rec && rec.since ? now : Math.max(now, best[id] || 0);
};
const lessonShare = (done, id) => shareOf(bestNow(done[`lesson-${id}`]));

// A row of a card, ready to show: its exercises (as the exercise layer wants them), size and progress.
// A lesson counts its questions (one after each card, then the check) and its best score.
function prepareRow(row, best, done = {}, exam = 'cils', level = 'B2') {
  const lesson = row.lesson && LESSONS[row.lesson];
  const lessonQuestions = lesson ? stepsFor(lesson, exam, level).steps.filter((step) => step.kind !== 'card').length : 0;
  if (row.lesson && !(row.sets && row.sets.length)) {
    return { ...row, count: lessonQuestions, noun: 'domande', progress: lessonShare(done, row.lesson) };
  }
  if (row.translation) {
    const set = TRANSLATION_BY_ID[row.translation];
    return { ...row, count: set ? set.items.length : 0, progress: best[`trans-${row.translation}`] || 0 };
  }
  const sets = row.sets.map((id) => SET_BY_ID[id]).filter(Boolean);
  const kinds = new Set(sets.map((set) => set.type));
  const noun = kinds.size === 1 && kinds.has('cloze') ? 'spazi' : kinds.size === 1 && kinds.has('match') ? 'coppie' : 'domande';
  const parts = [...(row.lesson ? [lessonShare(done, row.lesson)] : []), ...sets.map((set) => setShare(done, best, set.id))];
  return {
    ...row,
    entry: { topic: row.title, sets },
    count: sets.reduce((sum, set) => sum + countItems(set), 0) + lessonQuestions,
    noun,
    progress: average(parts),
  };
}

const cardProgress = (card, best, done) => average(card.rows.map((row) => prepareRow(row, best, done).progress));

/* ---------- 1. the segments and their cards ---------- */

export function GrammarHome({ onOpen, onBack }) {
  const [segmentId, setSegmentId] = usePersistentState('gr_segment', GRAMMAR_SEGMENTS[0].id);
  const segment = GRAMMAR_SEGMENTS.find((item) => item.id === segmentId) || GRAMMAR_SEGMENTS[0];
  const best = useMemo(bestScores, []);
  const done = useDone();
  return (
    <div className="im-page im-carte-page gr-home">
      <div className="fc3-top">
        <button type="button" className="im-task-back" onClick={onBack} aria-label="Torna alle prove">
          <IconBack />
        </button>
        <h1>Grammatica</h1>
        <EnToggle />
      </div>
      <div className="im-seg2 gr-seg" role="tablist" aria-label="Grammatica">
        {GRAMMAR_SEGMENTS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={item.id === segment.id}
            className={item.id === segment.id ? 'on' : ''}
            onClick={() => setSegmentId(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="gr-cards">
        {segment.cards.map((card) => (
          <button key={card.id} type="button" className="gr-card" onClick={() => onOpen(card.id)}>
            <img src={scene(card.photo)} alt="" />
            <span className="gr-card-t">
              <b>{card.title}</b>
              <En it={card.title} />
              <em>{card.sample}</em>
              <span className="gr-bar" aria-hidden="true">
                <i style={{ width: `${Math.round(cardProgress(card, best, done) * 100)}%` }} />
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- 2. one card: its photo, then a short list ---------- */

export function GrammarCard({ card, exam, level, onBack }) {
  // What is open over the card: the rule, the exercises (on top of the rule), a translation set.
  const [rule, setRule] = useState(null);
  const [lesson, setLesson] = useState(null);
  const [drill, setDrill] = useState(null);
  const [translation, setTranslation] = useState(null);
  const [version, setVersion] = useState(0);
  const best = useMemo(bestScores, [version]);
  const done = useDone();
  const rows = card.rows.map((row) => prepareRow(row, best, done, exam, level));
  const drillRows = rows.filter((row) => row.entry);
  const photo = scene(card.photo);
  const refresh = () => setVersion((v) => v + 1);

  const openRow = (row) => {
    if (row.translation) setTranslation(row);
    else if (row.lesson) setLesson(row);
    else if (row.rule) setRule(row);
    else setDrill({ row, set: 0 });
  };
  // "Prossimo tema" goes to the next topic of the same card, round to the first.
  const nextOf = (row) => (drillRows.length > 1 ? drillRows[(drillRows.indexOf(row) + 1) % drillRows.length] : null);
  const drillRow = drill && drillRows.find((row) => row.title === drill.row.title);

  return (
    <div className="im-page im-carte-page gr-cardpage">
      <div className="gr-top">
        <button type="button" className="im-task-back" onClick={onBack} aria-label="Torna a Grammatica">
          <IconBack />
        </button>
        <span className="im-task-fill" />
        <EnToggle />
      </div>
      <div className="gr-strip">
        <img src={photo} alt="" />
        <h1>{card.title}</h1>
      </div>
      <En it={card.title} className="gr-strip-en" />
      <ul className="gr-list">
        {rows.map((row) => (
          <li key={row.title}>
            <button
              type="button"
              className={`gr-row${row.translation ? ' tr' : ''}${reached(row.level, level) ? '' : ' later'}`}
              onClick={() => openRow(row)}
            >
              <span className="gr-row-t">
                <b>{row.title}</b>
                <small>
                  {row.translation ? (
                    `${row.count} frasi da tradurre`
                  ) : (
                    <>
                      {row.lesson && <span className="gr-r">Lezione · </span>}
                      {!row.lesson && row.rule && <span className="gr-r">Regola · </span>}
                      {row.count} {row.noun}
                    </>
                  )}
                </small>
              </span>
              {reached(row.level, level) ? (
                <span
                  className="pv-ring"
                  style={{ '--p': `${Math.round(row.progress * 100)}%` }}
                  aria-label={`${Math.round(row.progress * 100)}%`}
                />
              ) : (
                <span className="gr-level">{row.level}</span>
              )}
            </button>
          </li>
        ))}
      </ul>

      {rule && (
        <RuleTask
          ruleId={rule.rule}
          from={rule.from || 0}
          title={rule.title}
          onPractice={() => setDrill({ row: rule, set: 0 })}
          onClose={() => {
            setRule(null);
            refresh();
          }}
        />
      )}
      {lesson && (
        <LessonTask
          lessonId={lesson.lesson}
          from={lesson.from || 0}
          title={lesson.title}
          exam={exam}
          level={reached(lesson.level, level) ? level : lesson.level}
          onPractice={lesson.sets && lesson.sets.length ? () => setDrill({ row: lesson, set: 0 }) : null}
          onClose={() => {
            setLesson(null);
            refresh();
          }}
        />
      )}
      {drillRow && (
        <TopicTask
          entry={drillRow.entry}
          setIndex={drill.set}
          photo={photo}
          onSelectSet={(set) => setDrill({ row: drillRow, set })}
          next={nextOf(drillRow) && nextOf(drillRow).entry}
          onOpenTopic={(title) => setDrill({ row: drillRows.find((row) => row.title === title), set: 0 })}
          onClose={() => {
            setDrill(null);
            refresh();
          }}
        />
      )}
      {translation && (
        <TranslationTask
          setId={translation.translation}
          title={translation.title}
          photo={photo}
          onClose={() => {
            setTranslation(null);
            refresh();
          }}
        />
      )}
    </div>
  );
}

/* ---------- 3. a rule, as a few short cards ---------- */

// "**word**" in the content shows as a highlighted word.
function Marked({ text }) {
  return text.split('**').map((part, k) => (k % 2 ? <b key={k}>{part}</b> : <Fragment key={k}>{part}</Fragment>));
}

// `long`: the topic's name takes two lines above the card, so the card is a line shorter.
function RuleCard({ card, long }) {
  const [showEn] = useEnglish();
  return (
    <div className={`gr-rule${long ? ' long' : ''}`}>
      <h2>{card.title}</h2>
      {card.formula && (
        <div className="gr-formula">
          <Marked text={card.formula} />
        </div>
      )}
      {card.text && <p className="gr-rule-text">{card.text}</p>}
      {card.table && (
        <table className="gr-table">
          <thead>
            <tr>
              {card.table.head.map((cell, k) => (
                <th key={k}>{cell}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {card.table.rows.map((row, r) => (
              <tr key={r}>
                {row.map((cell, k) => (k === 0 ? <th key={k}>{cell}</th> : <td key={k}><Marked text={cell} /></td>))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {card.rows && (
        <ul className="gr-ex">
          {card.rows.map((row, k) => (
            <li key={k}>
              <span>
                <Marked text={row.it} />
              </span>
              {showEn && row.en && <small className="im-en-line">{row.en}</small>}
            </li>
          ))}
        </ul>
      )}
      {card.note && (
        <p className="gr-note">
          <Marked text={card.note} />
        </p>
      )}
    </div>
  );
}

function RuleTask({ ruleId, from, title, onPractice, onClose }) {
  const cards = (RULES[ruleId] && RULES[ruleId].cards) || [];
  const [index, setIndex] = useState(Math.min(from, Math.max(0, cards.length - 1)));
  const card = cards[index];
  if (!card) return null;
  return (
    <TaskScreen
      title={title}
      strip={false}
      onClose={onClose}
      closeLabel="Torna alla lista"
      footer={
        <div className="fc3-nav gr-rule-nav">
          <button
            type="button"
            className="fc3-arrow"
            disabled={index === 0}
            onClick={() => setIndex(index - 1)}
            aria-label="Scheda precedente"
          >
            <IconBack size={24} />
          </button>
          <button type="button" className="fc3-know go" onClick={onPractice}>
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
      <RuleCard key={index} card={card} long={title.length > 24} />
    </TaskScreen>
  );
}
