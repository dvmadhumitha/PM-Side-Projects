/*
 * The "Perché?" chip and its sheet.
 *
 * It appears next to EN once an answer has been judged — never before, so it
 * cannot hint at what you were about to try. Inside: two or three questions
 * already written for the sentence in front of you, answered from the app's
 * own rules, offline and instantly; and a box for a question of your own,
 * which is the only thing that spends one of the day's AI calls.
 *
 * Answers are kept on the phone against the sentence, so asking the same thing
 * again costs nothing.
 */
import { useState } from 'react';
import { aiChat, aiErrorText } from '../app.js';
import { En } from '../shell/english.jsx';
import { askPrompt, questionsFor, splitAnswer } from '../exams/why.js';
import Sheet from './Sheet.jsx';

const STORE = 'why_answers';

function remembered() {
  try {
    return JSON.parse(localStorage.getItem(STORE) || '{}') || {};
  } catch {
    return {};
  }
}

function remember(key, value) {
  try {
    const all = remembered();
    all[key] = value;
    const keys = Object.keys(all);
    // Keep the last forty answers and no more.
    if (keys.length > 40) delete all[keys[0]];
    localStorage.setItem(STORE, JSON.stringify(all));
  } catch {
    /* no storage: the answer still shows, it is just not kept */
  }
}

function WhySheet({ sentence, english, onClose }) {
  const ready = questionsFor(sentence);
  const [open, setOpen] = useState(null); // an answered question
  const [asking, setAsking] = useState('');
  const [busy, setBusy] = useState(false);
  const [mine, setMine] = useState(null); // { q, it, en } or { q, error }

  const ask = async (e) => {
    e.preventDefault();
    const question = asking.trim();
    if (!question || busy) return;
    const key = `${sentence}\u0000${question.toLowerCase()}`;
    const kept = remembered()[key];
    if (kept) {
      setMine({ q: question, ...kept });
      setAsking('');
      return;
    }
    setBusy(true);
    setMine(null);
    try {
      const reply = await aiChat(askPrompt(sentence, question, english), { temperature: 0.3, maxTokens: 320 });
      const split = splitAnswer(reply);
      remember(key, split);
      setMine({ q: question, ...split });
      setAsking('');
    } catch (err) {
      setMine({ q: question, error: aiErrorText(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet title="Perché?" onClose={onClose}>
      <p className="wy-sentence" lang="it">
        {sentence}
      </p>
      {english && <p className="wy-en">{english}</p>}

      <div className="wy-list">
        {ready.map((item) => (
          <div key={item.id}>
            <button type="button" className={`wy-q${open === item.id ? ' on' : ''}`} onClick={() => setOpen(open === item.id ? null : item.id)}>
              {item.q}
              <En it={item.q} en={item.qEn} />
            </button>
            {open === item.id && (
              <div className="wy-a">
                <p lang="it">{item.a}</p>
                <En it={item.a} en={item.aEn} />
              </div>
            )}
          </div>
        ))}
      </div>

      <form className="wy-ask" onSubmit={ask}>
        <input value={asking} onChange={(e) => setAsking(e.target.value)} placeholder="Chiedi un'altra cosa…" aria-label="Chiedi un'altra cosa" lang="it" disabled={busy} />
        <button type="submit" disabled={busy || !asking.trim()} aria-label="Chiedi">
          {busy ? '···' : '↑'}
        </button>
      </form>

      {mine && (
        <div className="wy-a mine">
          <p className="wy-mine-q">{mine.q}</p>
          {mine.error ? (
            <p className="wy-err">{mine.error}</p>
          ) : (
            <>
              <p lang="it">{mine.it}</p>
              {mine.en && <p className="wy-en">{mine.en}</p>}
            </>
          )}
        </div>
      )}

      {!ready.length && !mine && (
        <p className="wy-none">
          Su questa frase non ho niente di pronto: chiedi pure qui sopra.
          <En it="niente di pronto" en="Nothing ready for this one — ask above." />
        </p>
      )}
    </Sheet>
  );
}

export default function WhyChip({ sentence, english }) {
  const [open, setOpen] = useState(false);
  if (!sentence) return null;
  return (
    <>
      <button type="button" className="wy-chip" onClick={() => setOpen(true)} aria-label="Perché?">
        ? Perché
      </button>
      {open && <WhySheet sentence={sentence} english={english} onClose={() => setOpen(false)} />}
    </>
  );
}
