/*
 * Traduci: one English sentence at a time, written in Italian and corrected by
 * the AI examiner (the same check as before: a mark out of 10, what to change
 * and why). The corrections show inside your own sentence, with the model
 * translation under it. At the end: the score (an answer counts from 6 of 10)
 * and the sentences to look at again. Saved to the progress report as
 * trans-<set id>, as before.
 */
import { Fragment, useState } from 'react';
import {
  AiQuotaNote,
  Ai as aiEnabled,
  aiErrorText,
  Mi as checkTranslation,
  k as isSpeechSupported,
  At as recordAttempt,
  j as speakLine,
  M as stopSpeech,
} from '../app.js';
import translationSets from '../data/translation-sets.json';
import { ScoreLine } from '../shell/celebrate.jsx';
import { IconCheck, IconClose, IconSpeaker } from '../shell/icons.jsx';
import { examPace } from '../shell/timer.jsx';
import TaskScreen from './TaskScreen.jsx';

const GOOD = 6;

// Your sentence with each correction in place: the words to change struck out, the better ones after.
function Corrected({ text, corrections }) {
  const parts = [];
  const missing = [];
  let rest = text;
  for (const fix of corrections) {
    const said = (fix.said || '').trim();
    const at = said ? rest.toLowerCase().indexOf(said.toLowerCase()) : -1;
    if (at === -1) {
      missing.push(fix);
      continue;
    }
    parts.push(rest.slice(0, at));
    parts.push({ said: rest.slice(at, at + said.length), better: fix.better });
    rest = rest.slice(at + said.length);
  }
  parts.push(rest);
  return (
    <>
      <p className="tr-mine">
        {parts.map((part, k) =>
          typeof part === 'string' ? (
            <Fragment key={k}>{part}</Fragment>
          ) : (
            <Fragment key={k}>
              <s>{part.said}</s> <ins>{part.better}</ins>
            </Fragment>
          ),
        )}
      </p>
      {missing.map((fix, k) => (
        <p key={k} className="tr-mine small">
          <s>{fix.said}</s> → <ins>{fix.better}</ins>
        </p>
      ))}
    </>
  );
}

export default function TranslationTask({ setId, title, photo, onClose }) {
  const set = translationSets.find((item) => item.id === setId);
  const total = set ? set.items.length : 0;
  const [index, setIndex] = useState(0);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [scores, setScores] = useState([]);
  const [finished, setFinished] = useState(false);
  if (!set) return null;
  const item = set.items[index];
  const good = scores.filter((score) => score >= GOOD).length;

  const check = async () => {
    if (!text.trim() || busy) return;
    setBusy(true);
    const answer = await checkTranslation(item.en, text.trim(), item.it, item.note || '');
    setBusy(false);
    setResult(answer && !answer.error ? answer : { error: (answer && answer.error) || 'network' });
  };

  const next = () => {
    const all = [...scores, result && !result.error ? result.score ?? 0 : 0];
    setScores(all);
    if (index + 1 >= total) {
      recordAttempt({ section: 'grammatica', taskId: `trans-${set.id}`, score: all.filter((s) => s >= GOOD).length, max: total });
      setFinished(true);
    } else {
      setIndex(index + 1);
      setText('');
      setResult(null);
    }
    stopSpeech();
  };

  const again = () => {
    setIndex(0);
    setText('');
    setResult(null);
    setScores([]);
    setFinished(false);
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
  ) : result && result.error ? (
    <button type="button" className="im-btn primary" onClick={() => setResult(null)}>
      Riprova
    </button>
  ) : result ? (
    <button type="button" className="im-btn primary" onClick={next}>
      {index + 1 < total ? 'Avanti' : 'Vedi il risultato'}
    </button>
  ) : (
    <button type="button" className="im-btn primary" disabled={!text.trim() || busy || !aiEnabled()} onClick={check}>
      {busy ? 'Controllo…' : 'Controlla'}
    </button>
  );

  const score = result && !result.error ? result.score ?? 0 : null;
  const verdict = score == null ? '' : score >= 8 ? 'Giusto!' : score >= GOOD ? 'Quasi!' : 'Da rivedere';
  const tone = score == null ? '' : score >= 8 ? ' ok' : score >= GOOD ? ' near' : ' ko';
  const review = set.items.filter((_, k) => (scores[k] ?? 0) < GOOD);

  return (
    <TaskScreen
      photo={photo}
      title={title}
      onClose={onClose}
      closeLabel="Torna alla lista"
      footer={footer}
      timer={{ seconds: examPace('strutture', null, total), what: `queste ${total} frasi`, resetKey: set.id, done: finished }}
    >
      <div className="im-gr-progress" aria-hidden="true">
        <div style={{ width: `${((finished ? total : index + (result ? 1 : 0)) / total) * 100}%` }} />
      </div>

      {finished ? (
        <>
          <ScoreLine score={good} total={total} />
          {review.length > 0 && (
            <ul className="im-gr-review">
              {review.map((row) => (
                <li key={row.en}>
                  <span className="im-gr-review-q">{row.en}</span>
                  <b>{row.it}</b>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <>
          <p className="tr-en" lang="en">
            {item.en}
          </p>
          {!aiEnabled() ? (
            <p className="im-note">La correzione con l’AI non è attiva in questa versione.</p>
          ) : result && !result.error ? null : (
            // Once checked, the answer shows in the correction below, so the box goes.
            <>
              <textarea
                className="tr-box"
                placeholder="In italiano…"
                value={text}
                rows={3}
                lang="it"
                disabled={busy || Boolean(result)}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    if (!result) check();
                  }
                }}
              />
              {!result && <AiQuotaNote />}
            </>
          )}
          {result && result.error && <p className="im-note warn">{aiErrorText(result.error, 'Errore di rete: riprova.')}</p>}
          {result && !result.error && (
            <div className={`tr-res${tone}`}>
              <div className="tr-verdict">
                {score >= GOOD ? <IconCheck size={18} /> : <IconClose size={18} />}
                <span>{verdict}</span>
                <em>{score} su 10</em>
              </div>
              {result.corrections && result.corrections.length > 0 ? (
                <Corrected text={text.trim()} corrections={result.corrections} />
              ) : (
                <p className="tr-mine">{text.trim()}</p>
              )}
              {result.corrections && result.corrections.length > 0 && result.corrections[0].why && (
                <p className="tr-why">{result.corrections.map((fix) => fix.why).filter(Boolean).slice(0, 2).join(' ')}</p>
              )}
              <p className="tr-model">
                <span>{item.it}</span>
                {isSpeechSupported() && (
                  <button
                    type="button"
                    className="tr-say"
                    aria-label="Ascolta"
                    onClick={() => {
                      stopSpeech();
                      speakLine(item.it);
                    }}
                  >
                    <IconSpeaker size={18} />
                  </button>
                )}
              </p>
            </div>
          )}
        </>
      )}
    </TaskScreen>
  );
}
