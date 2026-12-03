/*
 * Parole · Carte: flashcards. One card at a time (tap to turn it, then "La so"
 * or "Ancora"), a quiz on the same deck and the ten words of the day. The deck
 * is chosen from the card's own header, in a sheet, so the new deck appears
 * right below the choice. Everything is saved under the same storage keys as before: fc_deck,
 * fc_idx, fc_known, fc_streak and, for the quiz, fcq_<deck>_<date>_i / _a / _d.
 */
import { useEffect, useMemo, useState } from 'react';
import {
  $e as buildQuiz,
  Ge as countStudyDay,
  Ke as PHRASE_DECK_IDS,
  M as stopSpeech,
  N as usePersistentState,
  Ue as TODAY,
  We as readStreak,
  Ze as colourForWord,
  j as speakLine,
  k as isSpeechSupported,
  qe as getWordsOfTheDay,
  tt as ALL_CARDS,
} from '../app.js';
import cardPhotos from '../data/card-photos.json';
import decks from '../data/flashcard-decks.json';
import { ScoreLine } from '../shell/celebrate.jsx';
import { IconBack, IconCheck, IconChevron, IconClose } from '../shell/icons.jsx';
import Sheet from './Sheet.jsx';
import TaskScreen from './TaskScreen.jsx';

const scene = (name) => `${import.meta.env.BASE_URL}img/scenes/${name}.jpg`;
const QUIZ_PHOTO = scene('biblioteca');

/*
 * A card shows a photo of its own word when there is one (data/card-photos.json:
 * a whole photo, or one object framed in a bigger photo). A word you can't
 * picture ("ogni giorno", "guarire") shows as type on its deck's colour, with
 * its example, rather than under a photo that says nothing about it.
 */
const PHOTO_ROOT = `${import.meta.env.BASE_URL}img/`;
const photoFor = (card) => {
  const spec = cardPhotos[card.it];
  return spec && typeof spec === 'object' ? { ...spec, src: PHOTO_ROOT + spec.img } : null;
};

// The deck's colour for its type cards: terracotta for verbs, gold for time and
// numbers, green for everything else.
const TINT = {
  verbs: '#f8e5dd',
  'verbs-essential': '#f8e5dd',
  'verbs-daily': '#f8e5dd',
  'verbs-move': '#f8e5dd',
  adjectives: '#f6ecd6',
  time: '#f6ecd6',
  numbers: '#f6ecd6',
  calendar: '#f6ecd6',
};
const tintFor = (deckId) => TINT[deckId] || '#e7f1ec';

// The decks offered first in the deck sheet; the rest follow under "Altri mazzi".
const FEATURED_DECK_IDS = new Set([
  'everyday',
  'health',
  'work',
  'food',
  'home',
  'verbs',
  'verbs-essential',
  'adjectives',
  'frasi-utili',
  'prova-orale',
  'prova-scritta',
]);

const TOTAL_CARDS = decks.reduce((sum, deck) => sum + deck.cards.length, 0);

// Some decks hold whole phrases: they are set smaller so they fit the card.
const sizeOf = (text) => (text.length > 60 ? ' xl' : text.length > 28 ? ' l' : text.length > 14 ? ' m' : '');

/* ---------- icons this screen needs, in the style of shell/icons.jsx ---------- */

const line = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

function IconSpeaker({ size = 22 }) {
  return (
    <svg {...line} width={size} height={size}>
      <path d="M11 5L6 9H2v6h4l5 4V5z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" />
    </svg>
  );
}

function IconTurn({ size = 14 }) {
  return (
    <svg {...line} width={size} height={size}>
      <path d="M3 12a9 9 0 0 1 15.5-6.3L21 8" />
      <path d="M21 3v5h-5" />
    </svg>
  );
}

function IconAgain({ size = 22 }) {
  return (
    <svg {...line} width={size} height={size}>
      <path d="M1 4v6h6" />
      <path d="M3.5 15a9 9 0 1 0 2.1-9.4L1 10" />
    </svg>
  );
}

function IconStreak({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M13 2L4.09 12.52a.5.5 0 0 0 .41.78h5.01L8 22l10.91-10.52a.5.5 0 0 0-.41-.78h-5.01L13 2z" />
    </svg>
  );
}

/* ---------- the quiz on the current deck ---------- */

function DeckQuiz({ cards, deckId, deckLabel, onClose }) {
  // The questions are the same all day for a deck, so a quiz can be picked up again.
  const questions = useMemo(() => buildQuiz(cards, String(deckId)), [deckId]);
  const storageKey = `fcq_${deckId}_${TODAY}`;
  const [index, setIndex] = usePersistentState(`${storageKey}_i`, 0);
  const [answers, setAnswers] = usePersistentState(`${storageKey}_a`, {});
  const [done, setDone] = usePersistentState(`${storageKey}_d`, false);

  const total = questions.length;
  const question = questions[index] || questions[0];
  const chosen = answers[index];
  const answered = chosen !== undefined;
  const score = Object.entries(answers).filter(([i, option]) => questions[i] && option === questions[i].a).length;

  const choose = (option) => {
    if (!answered) setAnswers((a) => ({ ...a, [index]: option }));
  };
  const advance = () => {
    if (index + 1 < total) setIndex(index + 1);
    else setDone(true);
  };
  const restart = () => {
    setIndex(0);
    setAnswers({});
    setDone(false);
  };

  const footer = done ? (
    <>
      <button type="button" className="im-btn secondary" onClick={restart}>
        Riprova
      </button>
      {/* Leaving is a "back" step, like the close button of the task screen. */}
      <button type="button" className="im-btn primary" onClick={() => window.history.back()}>
        Torna alle carte
      </button>
    </>
  ) : (
    <div className="im-footer-stack">
      {!answered && <span className="im-footer-hint">Scegli una risposta.</span>}
      <button type="button" className="im-btn primary" disabled={!answered} onClick={advance}>
        {index + 1 < total ? 'Avanti' : 'Vedi il risultato'}
      </button>
    </div>
  );

  return (
    <TaskScreen
      photo={QUIZ_PHOTO}
      overline={done ? 'Risultato' : `Domanda ${index + 1} di ${total}`}
      title={`Quiz · ${deckLabel}`}
      onClose={onClose}
      closeLabel="Torna alle carte"
      footer={footer}
    >
      {done ? (
        <>
          <p className="im-fc-percent">{Math.round((score / total) * 100)}%</p>
          <ScoreLine score={score} total={total} />
        </>
      ) : (
        <>
          <div className="im-fc-bar" aria-hidden="true">
            <div style={{ width: `${(index / total) * 100}%` }} />
          </div>
          <fieldset className="im-question">
            <legend>
              <span className="im-overline">Che cosa significa?</span>
              <span className="im-question-text im-fc-quiz-word">{question.it}</span>
            </legend>
            {question.opts.map((option, oi) => {
              const isChosen = chosen === oi;
              let state = '';
              if (answered && oi === question.a) state = ' correct';
              else if (answered && isChosen) state = ' wrong';
              return (
                <button
                  key={oi}
                  type="button"
                  className={`im-option${state}`}
                  aria-pressed={isChosen}
                  disabled={answered}
                  onClick={() => choose(oi)}
                >
                  <span>{option}</span>
                  {answered && oi === question.a && <IconCheck size={20} />}
                  {answered && isChosen && oi !== question.a && <IconClose size={20} />}
                  {answered && oi === question.a && <span className="im-sr">Risposta corretta</span>}
                  {answered && isChosen && oi !== question.a && <span className="im-sr">La tua risposta, sbagliata</span>}
                </button>
              );
            })}
          </fieldset>
          {answered && (
            <p className={`im-fc-fb ${chosen === question.a ? 'ok' : 'no'}`} role="status">
              {chosen === question.a ? <IconCheck size={18} /> : <IconClose size={18} />}
              <span>
                {chosen === question.a ? (
                  'Corretto!'
                ) : (
                  <>
                    Risposta giusta: <b>{question.opts[question.a]}</b>
                  </>
                )}
              </span>
            </p>
          )}
          <div className="im-fc-quiz-status">
            <span>
              Corrette: <b>{score}</b>
            </span>
            <button type="button" className="im-linkbtn subtle" onClick={restart}>
              Ricomincia il quiz
            </button>
          </div>
        </>
      )}
    </TaskScreen>
  );
}

/* ---------- one of the ten words of the day ---------- */

// Words are type only, like every card; a colour word shows its colour.
function WordOfTheDay({ word }) {
  const colour = word.deckId === 'colours' ? colourForWord(word.it) : null;
  return (
    <li className="im-fc-tile">
      {colour && <span className="im-fc-tile-media" style={{ background: colour }} aria-hidden="true" />}
      <span className="im-fc-tile-text">
        <b>{word.it}</b>
        <small>{word.en}</small>
      </span>
    </li>
  );
}

/* ---------- the side of the card that is showing ---------- */

// Front: the word on its own photo, or as type on the deck's colour (the colours
// deck shows the colour itself). Back: the translation and the example, on green.
// "Ascolta" and "Tocca per girare" sit under the text, outside this face.
function CardFace({ card, flipped, isPhraseCard, colour, photo, tint }) {
  if (flipped) {
    return (
      <span className="im-fc-face back">
        <span className="im-fc-text">
          <span className="im-overline on-photo">{isPhraseCard ? 'Risposta' : 'Inglese'}</span>
          <span className={`im-fc-word${sizeOf(card.en)}`}>{card.en}</span>
          {card.ex && <span className="im-fc-example">“{card.ex}”</span>}
        </span>
      </span>
    );
  }
  const overline = isPhraseCard ? card.deckLabel : 'Italiano';
  if (photo) {
    const framed = photo.z ? { objectPosition: `${photo.x}% ${photo.y}%`, transform: `scale(${photo.z})`, transformOrigin: `${photo.x}% ${photo.y}%` } : undefined;
    return (
      <span className="im-fc-face photo">
        <img src={photo.src} alt="" style={framed} />
        <span className="im-fc-scrim" aria-hidden="true" />
        <span className="im-fc-decklabel on-photo">{card.deckLabel}</span>
        <span className="im-fc-text">
          <span className="im-overline on-photo">{overline}</span>
          <span className={`im-fc-word${sizeOf(card.it)}`}>{card.it}</span>
        </span>
      </span>
    );
  }
  return (
    <span className={`im-fc-face type${colour ? ' colour' : ''}`} style={{ '--tint': tint }}>
      {/* a phrase card already names its deck in the overline */}
      {!isPhraseCard && <span className="im-fc-decklabel">{card.deckLabel}</span>}
      {colour && <span className="im-fc-swatch" style={{ background: colour }} aria-hidden="true" />}
      <span className="im-fc-text">
        <span className="im-overline">{overline}</span>
        <span className={`im-fc-word${sizeOf(card.it)}`}>{card.it}</span>
        {!isPhraseCard && card.ex && <span className="im-fc-example">“{card.ex}”</span>}
      </span>
    </span>
  );
}

/* ---------- the screen ---------- */

export default function Flashcards() {
  const [deckId, setDeckId] = usePersistentState('fc_deck', ALL_CARDS);
  const [index, setIndex] = usePersistentState('fc_idx', 0);
  // Known cards are remembered by their position in the deck, as before.
  const [known, setKnown] = usePersistentState('fc_known', []);
  const [flipped, setFlipped] = useState(false);
  const [quizOpen, setQuizOpen] = useState(false);
  const [streak, setStreak] = useState(readStreak);
  const [countedToday, setCountedToday] = useState(() => readStreak().last === TODAY);
  const [deckSheet, setDeckSheet] = useState(false);
  const wordsOfTheDay = useMemo(getWordsOfTheDay, []);

  const deck = decks.find((item) => item.id === deckId);
  const deckLabel = deck ? deck.label : 'Tutte le carte';
  const cards = useMemo(
    () =>
      deckId === ALL_CARDS
        ? decks.flatMap((item) => item.cards.map((card) => ({ ...card, deckLabel: item.label, deckId: item.id })))
        : (deck ? deck.cards : []).map((card) => ({ ...card, deckLabel: deck.label, deckId })),
    [deckId],
  );
  const card = cards[index] ?? cards[0];
  const deckGroups = [
    {
      label: 'Per cominciare',
      items: [{ id: ALL_CARDS, label: 'Tutte le carte', count: TOTAL_CARDS }].concat(
        decks.filter((item) => FEATURED_DECK_IDS.has(item.id)).map((item) => ({ id: item.id, label: item.label, count: item.cards.length })),
      ),
    },
    {
      label: 'Altri mazzi',
      items: decks.filter((item) => !FEATURED_DECK_IDS.has(item.id)).map((item) => ({ id: item.id, label: item.label, count: item.cards.length })),
    },
  ];

  // The phrase decks have an English prompt on the front and the Italian on the back.
  const isPhraseCard = Boolean(card) && PHRASE_DECK_IDS.has(card.deckId);
  const colour = card && card.deckId === 'colours' ? colourForWord(card.it) : null;
  const photo = card && !colour ? photoFor(card) : null;
  const canSpeak = isSpeechSupported();
  // The Italian can be heard from both sides; a phrase card's front is English.
  const canListen = Boolean(card) && (!isPhraseCard || flipped);
  const onDark = flipped || Boolean(photo);

  useEffect(() => () => stopSpeech(), []);

  const flip = () => setFlipped((value) => !value);
  const next = () => {
    if (!cards.length) return;
    setIndex((i) => (i + 1) % cards.length);
    setFlipped(false);
  };
  const previous = () => {
    if (!cards.length) return;
    setIndex((i) => (i - 1 + cards.length) % cards.length);
    setFlipped(false);
  };
  const randomCard = () => {
    if (!cards.length) return;
    setIndex(Math.floor(Math.random() * cards.length));
    setFlipped(false);
  };

  // "La so" or "Ancora": the first card judged each day counts for the streak.
  const judge = (isKnown) => {
    if (!countedToday) {
      setCountedToday(true);
      try {
        setStreak(countStudyDay());
      } catch {
        /* storage unavailable: study goes on without a streak */
      }
    }
    if (isKnown) setKnown((list) => [...new Set([...list, index])]);
    next();
  };

  const startOver = () => {
    setKnown([]);
    setIndex(0);
    setFlipped(false);
  };

  // Picking a deck closes the sheet: the first card of the new deck is right there.
  const chooseDeck = (id) => {
    stopSpeech();
    if (id !== deckId) {
      setDeckId(id);
      setIndex(0);
      setFlipped(false);
    }
    window.history.back();
  };

  const speak = () => {
    stopSpeech();
    speakLine(card.it);
  };

  // Keyboard, as before: arrows to browse, space to turn, K "la so", R "ancora".
  useEffect(() => {
    if (quizOpen) return undefined;
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const key = e.key || '';
      const tag = e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      // The row of words scrolls with the arrow keys when it has the focus.
      if (e.target.closest && e.target.closest('.im-fc-words')) return;
      if (key === 'ArrowRight') next();
      else if (key === 'ArrowLeft') previous();
      else if (key === ' ') {
        // On a button, space already presses that button.
        if (tag === 'BUTTON') return;
        e.preventDefault();
        flip();
      } else if (key.toLowerCase() === 'k') judge(true);
      else if (key.toLowerCase() === 'r') judge(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, cards.length, countedToday, quizOpen]);

  return (
    <div className="im-fc">
      <section className="im-fc-study" aria-label="Carte">
        <div className="im-fc-head">
          <button type="button" className="im-fc-deckpick" aria-haspopup="dialog" onClick={() => setDeckSheet(true)}>
            <span className="im-overline">Mazzo</span>
            <span className="im-fc-deckpick-name">
              <b>{deckLabel}</b>
              <IconChevron size={16} />
            </span>
          </button>
          <span className="im-fc-count">
            Carta {index + 1} di {cards.length}
          </span>
        </div>
        <div className="im-fc-bar" aria-hidden="true">
          <div style={{ width: `${cards.length ? Math.min(100, ((index + 1) / cards.length) * 100) : 0}%` }} />
        </div>

        {card ? (
          <>
            <div className="im-fc-stage">
              <span className="im-fc-under far" aria-hidden="true" />
              <span className="im-fc-under near" aria-hidden="true" />
              <button type="button" className="im-fc-card" onClick={flip}>
                {/* Keyed by side, so turning the card replays the short turn animation. */}
                <CardFace
                  key={flipped ? 'back' : 'front'}
                  card={card}
                  flipped={flipped}
                  isPhraseCard={isPhraseCard}
                  colour={colour}
                  photo={photo}
                  tint={tintFor(card.deckId)}
                />
              </button>
              {/* Over the card's bottom edge: hear it, and how to turn it. */}
              <div className={`im-fc-cardbar${onDark ? ' on-dark' : ''}`}>
                {canListen ? (
                  <button type="button" className="im-fc-listen" onClick={speak} disabled={!canSpeak}>
                    <span className="dot" aria-hidden="true">
                      <IconSpeaker size={16} />
                    </span>
                    {canSpeak ? 'Ascolta' : 'Audio non disponibile'}
                  </button>
                ) : (
                  <span />
                )}
                <span className="im-fc-turn" aria-hidden="true">
                  <IconTurn /> Tocca per girare
                </span>
              </div>
              {/* Tells a screen reader what is on the other side once the card is turned. */}
              <span className="im-sr" aria-live="polite">
                {flipped ? card.en : ''}
              </span>
            </div>

            <div className="im-fc-judge">
              <button type="button" className="im-btn secondary" onClick={() => judge(false)}>
                <IconAgain size={18} /> Ancora
              </button>
              <button type="button" className="im-btn primary" onClick={() => judge(true)}>
                <IconCheck size={18} /> La so
              </button>
            </div>

            <div className="im-fc-browse" role="group" aria-label="Sfoglia le carte">
              <button type="button" onClick={previous}>
                <IconBack size={16} /> Precedente
              </button>
              <button type="button" onClick={randomCard}>
                A caso
              </button>
              <button type="button" onClick={next}>
                Successiva <IconChevron size={16} />
              </button>
            </div>
          </>
        ) : (
          <p className="im-note warn">Questo mazzo non c’è più: scegline un altro.</p>
        )}

        <div className="im-fc-status">
          <span>
            Sapute: <b>{new Set(known).size}</b>
          </span>
          {streak.count > 0 && (
            <span className="im-fc-streak">
              <IconStreak size={16} />
              {streak.count === 1 ? '1 giorno di fila' : `${streak.count} giorni di fila`}
            </span>
          )}
        </div>
        <div className="im-fc-actions">
          <button type="button" className="im-linkbtn" disabled={!card} onClick={() => setQuizOpen(true)}>
            Quiz su questo mazzo
          </button>
          <button type="button" className="im-linkbtn subtle" onClick={startOver}>
            Ricomincia da capo
          </button>
        </div>
        <p className="im-fc-keys">
          Tastiera: <kbd>←</kbd> <kbd>→</kbd> sfoglia · <kbd>spazio</kbd> gira · <kbd>K</kbd> la so ·{' '}
          <kbd>R</kbd> ancora
        </p>
      </section>

      <section>
        <div className="im-fc-section-head">
          <h2 className="im-overline">Parole del giorno</h2>
          <span>10 parole · oggi</span>
        </div>
        <ul className="im-fc-words" tabIndex={0} aria-label="Parole del giorno">
          {wordsOfTheDay.map((word, i) => (
            <WordOfTheDay key={i} word={word} />
          ))}
        </ul>
      </section>

      {deckSheet && (
        <Sheet title="Scegli un mazzo" onClose={() => setDeckSheet(false)}>
          {deckGroups.map((group) => (
            <section key={group.label}>
              <h3 className="im-overline as-heading">{group.label}</h3>
              <ul className="im-fc-decks">
                {group.items.map((item) => {
                  const on = item.id === deckId;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        className={`im-fc-deck${on ? ' on' : ''}`}
                        aria-pressed={on}
                        onClick={() => chooseDeck(item.id)}
                      >
                        <b>{item.label}</b>
                        <small>{item.count} carte</small>
                        <span className="im-fc-deck-mark">{on && <IconCheck size={18} />}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </Sheet>
      )}

      {quizOpen && (
        <DeckQuiz cards={cards} deckId={deckId} deckLabel={deckLabel} onClose={() => setQuizOpen(false)} />
      )}
    </div>
  );
}
