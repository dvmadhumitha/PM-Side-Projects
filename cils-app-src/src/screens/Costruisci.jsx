/*
 * Parole · Costruisci: from words to sentences, at the learner's level.
 *
 *   Costruisci   the level's six situations as photo tiles; the chip beside the
 *                title changes the level (it starts at the exam's own)
 *   Unit         a layer over them: four sentences, each in three steps, one
 *                step at a time
 *                  1 the words into a phrase, tapped (one tile is a trap)
 *                  2 the phrase comes back as one green tile, inside a sentence
 *                  3 a new sentence, typed: checked on the phone and, when the
 *                    phone finds no match and the AI examiner is online, by it
 *                then the score and only the sentences to look at again.
 *
 * Right and wrong show at once; the reason only when wrong; a right sentence
 * is read aloud. The words: data/costruisci.json (A1 to B2, the same for CILS,
 * CELI and PLIDA). The checking: exams/costruisci.js. Each situation's last
 * score is kept with the level banks' records (exams/progress.js).
 */
import { Fragment, useMemo, useState } from 'react';
import {
  AiQuotaNote,
  Ai as aiEnabled,
  chosenLevel,
  Mi as checkTranslation,
  isSpeechSupported,
  speakLine,
  stopSpeech,
} from '../app.js';
import data from '../data/costruisci.json';
import { STEPS, checkAnswer, shown, shuffled, tilesFor } from '../exams/costruisci.js';
import { markDone, useDone } from '../exams/progress.js';
import { ScoreLine } from '../shell/celebrate.jsx';
import { useEnglish } from '../shell/english.jsx';
import { firstName } from '../shell/greetings.js';
import { IconCheck, IconChevron, IconClose, IconSpeaker } from '../shell/icons.jsx';
import ToolTop from '../shell/ToolTop.jsx';
import Sheet from './Sheet.jsx';
import TaskScreen from './TaskScreen.jsx';

const scene = (name) => `${import.meta.env.BASE_URL}img/scenes/${name}.webp`;
const LEVELS = data.levels.map((l) => l.level);
const UNITS_OF = Object.fromEntries(data.levels.map((l) => [l.level, l.units]));
const LEVEL_KEY = 'allora_costruisci_level';
// An AI mark from 6 of 10 counts, as in Traduci.
const GOOD = 6;

// The level to open on: the one chosen here, until the exam's own level changes.
function startLevel() {
  const exam = chosenLevel();
  try {
    const saved = JSON.parse(localStorage.getItem(LEVEL_KEY) || 'null');
    if (saved && saved.exam === exam && LEVELS.includes(saved.level)) return saved.level;
  } catch {
    /* nothing saved: the exam's level */
  }
  return exam;
}

// The learner's own ending (arrivato or arrivata), as Frasi and Vita keep it.
function ending() {
  try {
    return JSON.parse(localStorage.getItem('vita_who')) === 'm' ? 'm' : 'f';
  } catch {
    return 'f';
  }
}

function say(text) {
  if (!isSpeechSupported()) return;
  stopSpeech();
  speakLine(text);
}

function SayButton({ text }) {
  if (!isSpeechSupported()) return null;
  return (
    <button type="button" className="tr-say" aria-label="Ascolta" onClick={() => say(text)}>
      <IconSpeaker size={18} />
    </button>
  );
}

// A sentence with its changes in place: the words to take away struck out, the right ones after.
function Changes({ ops }) {
  return ops.map((op, k) => (
    <Fragment key={k}>
      {k > 0 && ' '}
      {'keep' in op ? (
        op.keep
      ) : (
        <>
          {op.cut && <s>{op.cut}</s>}
          {op.cut && op.put && ' '}
          {op.put && <ins>{op.put}</ins>}
        </>
      )}
    </Fragment>
  ));
}

// The AI examiner's corrections, set in the learner's own sentence.
function fromCorrections(text, corrections) {
  const ops = [];
  let rest = text;
  for (const fix of corrections || []) {
    const said = (fix.said || '').trim();
    const at = said ? rest.toLowerCase().indexOf(said.toLowerCase()) : -1;
    if (at === -1) continue;
    if (rest.slice(0, at).trim()) ops.push({ keep: rest.slice(0, at).trim() });
    ops.push({ cut: rest.slice(at, at + said.length), put: fix.better });
    rest = rest.slice(at + said.length);
  }
  if (rest.trim()) ops.push({ keep: rest.trim() });
  return ops;
}

/* ---------- one situation: four sentences, three steps each ---------- */

function Unit({ unit, onClose }) {
  const options = useMemo(() => ({ who: ending(), name: firstName() || 'Priya' }), []);
  const steps = useMemo(() => unit.ladders.flatMap((ladder) => STEPS.map((kind) => ({ ladder, kind }))), [unit]);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState([]);
  const [outcome, setOutcome] = useState(null);
  const [chosen, setChosen] = useState([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [finished, setFinished] = useState(false);
  const [order, setOrder] = useState(() => shuffledFor(steps[0]));

  function shuffledFor(item) {
    return item.kind === 'own' ? [] : shuffled(tilesFor(item.ladder, item.kind, options));
  }

  const item = steps[index];
  const step = item.ladder[item.kind];
  const right = shown(step.it, options);
  const tiles = item.kind === 'own' ? [] : order;
  const tileById = Object.fromEntries(tiles.map((t) => [t.id, t]));
  const need = tiles.filter((t) => !t.trap).length;
  const total = steps.length;
  const good = results.filter(Boolean).length;

  const finish = (ok, extra = {}) => {
    setOutcome({ ok, ...extra });
    if (ok) say(extra.against || right);
  };

  const checkTiles = () => {
    const built = chosen.map((id) => tileById[id].text).join(' ');
    finish(checkAnswer(built, step, { name: options.name, exact: true }).ok);
  };

  const checkTyped = async () => {
    const mine = text.trim();
    if (!mine || busy) return;
    const local = checkAnswer(mine, step, options);
    if (local.ok) {
      finish(true, { diff: local.accents ? local.diff : null, against: shown(local.against, options) });
      return;
    }
    // Right in other words? The AI examiner decides, when it is there.
    if (aiEnabled() && !(typeof navigator !== 'undefined' && navigator.onLine === false)) {
      setBusy(true);
      const answer = await checkTranslation(shown(step.en, options), mine, right, step.why);
      setBusy(false);
      if (answer && !answer.error && answer.score >= GOOD) {
        finish(true, { diff: answer.corrections && answer.corrections.length ? fromCorrections(mine, answer.corrections) : null });
        return;
      }
    }
    finish(false, { diff: local.diff, against: shown(local.against, options) });
  };

  const next = () => {
    stopSpeech();
    const all = [...results, Boolean(outcome && outcome.ok)];
    setResults(all);
    if (index + 1 >= total) {
      markDone(`cos-${unit.id}`, all.filter(Boolean).length, total);
      setFinished(true);
      return;
    }
    setIndex(index + 1);
    setOrder(shuffledFor(steps[index + 1]));
    setOutcome(null);
    setChosen([]);
    setText('');
  };

  const again = () => {
    stopSpeech();
    setIndex(0);
    setResults([]);
    setOutcome(null);
    setChosen([]);
    setText('');
    setFinished(false);
    setOrder(shuffledFor(steps[0]));
  };

  const footer = finished ? (
    <>
      <button type="button" className="im-btn secondary" onClick={again}>
        Riprova
      </button>
      <button type="button" className="im-btn primary" onClick={() => window.history.back()}>
        Fine
      </button>
    </>
  ) : outcome ? (
    <button type="button" className="im-btn primary" onClick={next}>
      {index + 1 < total ? 'Avanti' : 'Vedi il risultato'}
    </button>
  ) : item.kind === 'own' ? (
    <button type="button" className="im-btn primary" disabled={!text.trim() || busy} onClick={checkTyped}>
      {busy ? 'Controllo…' : 'Controlla'}
    </button>
  ) : (
    <button type="button" className="im-btn primary" disabled={chosen.length < need} onClick={checkTiles}>
      Controlla
    </button>
  );

  const review = steps
    .map((s, k) => ({ ...s, ok: results[k] }))
    .filter((s) => s.ok === false)
    .map((s) => ({ en: shown(s.ladder[s.kind].en, options), it: shown(s.ladder[s.kind].it, options) }));
  const prompt = shown(step.en, options);

  return (
    <TaskScreen photo={scene(unit.photo)} title={unit.title} titleEn={unit.en} onClose={onClose} closeLabel="Torna a Costruisci" footer={footer}>
      <div className="im-gr-progress" role="progressbar" aria-label="Passi fatti" aria-valuemin={0} aria-valuemax={total} aria-valuenow={finished ? total : index + (outcome ? 1 : 0)}>
        <div style={{ width: `${((finished ? total : index + (outcome ? 1 : 0)) / total) * 100}%` }} />
      </div>

      {finished ? (
        <div className="cb-end">
          <ScoreLine score={good} total={total} />
          {review.length > 0 && (
            <ul className="im-gr-review">
              {review.map((row) => (
                <li key={`${row.en}${row.it}`}>
                  <span className="im-gr-review-q" lang="en">
                    {row.en}
                  </span>
                  <b>{row.it}</b>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <div className={`cb-one${outcome ? ' checked' : ''}`}>
          <p className={`tr-en${prompt.length > 52 ? ' long' : ''}`} lang="en">
            {prompt}
          </p>

          {item.kind === 'own' ? (
            outcome ? (
              <div className={`cb-res ${outcome.ok ? 'ok' : 'no'}`}>
                <p className="tr-mine">
                  <span className="cb-ico">{outcome.ok ? <IconCheck size={20} /> : <IconClose size={20} />}</span>
                  <span className="cb-text">{outcome.diff ? <Changes ops={outcome.diff} /> : text.trim()}</span>
                  <SayButton text={outcome.against || right} />
                </p>
                {!outcome.ok && <p className="cb-why">{shown(step.why, options)}</p>}
              </div>
            ) : (
              <>
                <textarea
                  className="tr-box cb-box"
                  placeholder="In italiano…"
                  value={text}
                  rows={2}
                  lang="it"
                  autoCapitalize="sentences"
                  autoCorrect="off"
                  spellCheck={false}
                  disabled={busy}
                  aria-label="La frase in italiano"
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      checkTyped();
                    }
                  }}
                />
                {aiEnabled() && <AiQuotaNote />}
              </>
            )
          ) : (
            <>
              <div className={`im-gr-built cb-line${outcome ? (outcome.ok ? ' ok' : ' no') : ''}`} aria-label="La tua frase">
                {chosen.map((id) => {
                  const tile = tileById[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      className={`im-gr-word placed${tile.brick ? ' cb-brick' : ''}`}
                      disabled={Boolean(outcome)}
                      aria-label={`Togli: ${tile.text}`}
                      onClick={() => setChosen(chosen.filter((c) => c !== id))}
                    >
                      {tile.text}
                    </button>
                  );
                })}
                {outcome && <span className="cb-ico">{outcome.ok ? <IconCheck size={20} /> : <IconClose size={20} />}</span>}
              </div>
              {outcome ? (
                !outcome.ok && (
                  <div className="cb-res no">
                    <p className="cb-right">
                      <span>{right}</span>
                      <SayButton text={right} />
                    </p>
                    <p className="cb-why">{shown(step.why, options)}</p>
                  </div>
                )
              ) : (
                <div className="im-gr-words cb-pool">
                  {tiles
                    .filter((t) => !chosen.includes(t.id))
                    .map((t) => (
                      <button key={t.id} type="button" className={`im-gr-word${t.brick ? ' cb-brick' : ''}`} onClick={() => setChosen([...chosen, t.id])}>
                        {t.text}
                      </button>
                    ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </TaskScreen>
  );
}

/* ---------- the level's six situations ---------- */

export default function Costruisci({ onBack }) {
  const [level, setLevel] = useState(startLevel);
  const [picking, setPicking] = useState(false);
  const [open, setOpen] = useState(null);
  const [english] = useEnglish();
  const done = useDone();
  const units = UNITS_OF[level];
  const unit = open ? units.find((u) => u.id === open) : null;

  const choose = (next) => {
    if (next !== level) {
      setLevel(next);
      try {
        localStorage.setItem(LEVEL_KEY, JSON.stringify({ level: next, exam: chosenLevel() }));
      } catch {
        /* no storage: the level lasts until the app closes */
      }
    }
    window.history.back();
  };

  return (
    <div className="im-page pt cb">
      <ToolTop title="Costruisci" onBack={onBack}>
        <button type="button" className="fc3-deck cb-level" aria-haspopup="dialog" aria-label={`Livello ${level}: cambia`} onClick={() => setPicking(true)}>
          <span>{level}</span>
          <IconChevron size={16} />
        </button>
      </ToolTop>
      <div className="pt-tiles cb-tiles">
        {units.map((u) => {
          const record = done[`cos-${u.id}`];
          return (
            <button
              key={u.id}
              type="button"
              className="im-tile"
              aria-label={record ? `${u.title}: ultima volta ${record.score} su ${record.max}` : u.title}
              onClick={() => setOpen(u.id)}
            >
              <img src={scene(u.photo)} alt="" />
              <span className="im-scrim" aria-hidden="true" />
              <span className="im-tile-text">
                <b>{u.title}</b>
                {english ? <small lang="en">{u.en}</small> : <small>{u.ladders.length} frasi</small>}
              </span>
              {record && (
                <span className="cb-prog" aria-hidden="true">
                  <i style={{ width: `${Math.round((record.score / record.max) * 100)}%` }} />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {picking && (
        <Sheet title="Scegli il livello" onClose={() => setPicking(false)}>
          <ul className="im-fc-decks">
            {data.levels.map((l) => {
              const on = l.level === level;
              return (
                <li key={l.level}>
                  <button type="button" className={`im-fc-deck cb-levelrow${on ? ' on' : ''}`} aria-pressed={on} onClick={() => choose(l.level)}>
                    <b>{l.level}</b>
                    <small>{l.units.map((u) => u.title).join(' · ')}</small>
                    <span className="im-fc-deck-mark">{on && <IconCheck size={18} />}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Sheet>
      )}

      {unit && <Unit key={unit.id} unit={unit} onClose={() => setOpen(null)} />}
    </div>
  );
}
