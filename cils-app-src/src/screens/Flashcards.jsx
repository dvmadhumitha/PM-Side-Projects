/*
 * Parole · Carte: flashcards, used the way most flashcard apps are. The arrows
 * are always there; tapping the card turns it (only if you want); "La so"
 * marks a word you know and moves on. "Fai il quiz" asks about this deck, or
 * 20 words at random from every deck. The deck is chosen from the chip at the
 * top, in a sheet. Saved on the device: fc_deck, fc_idx, fc_known_words,
 * fc_streak and, for a quiz, fcq_<deck>_<date>_i / _a / _d.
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
  tt as ALL_CARDS,
} from '../app.js';
import cardPhotos from '../data/card-photos.json';
import decks from '../data/flashcard-decks.json';
import { ScoreLine } from '../shell/celebrate.jsx';
import { EnToggle, useEnglish } from '../shell/english.jsx';
import { IconBack, IconCheck, IconChevron, IconClose } from '../shell/icons.jsx';
import Sheet from './Sheet.jsx';
import TaskScreen from './TaskScreen.jsx';

const scene = (name) => `${import.meta.env.BASE_URL}img/scenes/${name}.webp`;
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

/* ---------- the quiz on the current deck ---------- */

function DeckQuiz({ cards, deckId, deckLabel, limit, onClose }) {
  // The questions are the same all day for a deck, so a quiz can be picked up again.
  const questions = useMemo(() => {
    const all = buildQuiz(cards, String(deckId));
    return limit ? all.slice(0, limit) : all;
  }, [deckId, limit]);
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
  ) : answered ? (
    <button type="button" className="im-btn primary" onClick={advance}>
      {index + 1 < total ? 'Avanti' : 'Vedi il risultato'}
    </button>
  ) : null;

  return (
    <TaskScreen
      photo={QUIZ_PHOTO}
      strip={false}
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
        </>
      )}
    </TaskScreen>
  );
}

/* ---------- the side of the card that is showing ---------- */

// Front: the word on its own photo, or as type on the deck's colour (the colours
// deck shows the colour itself). Back: the translation and the example, on green.
// "Ascolta" and "Tocca per girare" sit under the text, outside this face.
// With EN on, the front also shows the English under the word (a phrase card's front is English already).
function CardFace({ card, flipped, isPhraseCard, colour, photo, tint, showEn }) {
  const english = showEn && !isPhraseCard ? <small className="im-en-line">{card.en}</small> : null;
  if (flipped) {
    return (
      <span className="im-fc-face back">
        <span className="im-fc-text">
          <span className={`im-fc-word${sizeOf(card.en)}`}>{card.en}</span>
          {card.ex && <span className="im-fc-example">“{card.ex}”</span>}
        </span>
      </span>
    );
  }
  if (photo) {
    const framed = photo.z ? { objectPosition: `${photo.x}% ${photo.y}%`, transform: `scale(${photo.z})`, transformOrigin: `${photo.x}% ${photo.y}%` } : undefined;
    return (
      <span className="im-fc-face photo">
        <img src={photo.src} alt="" style={framed} />
        <span className="im-fc-scrim" aria-hidden="true" />
        <span className="im-fc-text">
          <span className={`im-fc-word${sizeOf(card.it)}`}>{card.it}</span>
          {english}
        </span>
      </span>
    );
  }
  return (
    <span className={`im-fc-face type${colour ? ' colour' : ''}`} style={{ '--tint': tint }}>
      {colour && <span className="im-fc-swatch" style={{ background: colour }} aria-hidden="true" />}
      <span className="im-fc-text">
        <span className={`im-fc-word${sizeOf(card.it)}`}>{card.it}</span>
        {english}
        {!isPhraseCard && card.ex && <span className="im-fc-example">“{card.ex}”</span>}
      </span>
    </span>
  );
}

/* ---------- the screen ---------- */

// The words of one card marked "La so", remembered by the word itself.
const KNOWN_KEY = 'fc_known_words';

export default function Flashcards({ onBack }) {
  const [deckId, setDeckId] = usePersistentState('fc_deck', ALL_CARDS);
  const [index, setIndex] = usePersistentState('fc_idx', 0);
  const [known, setKnown] = usePersistentState(KNOWN_KEY, []);
  const [flipped, setFlipped] = useState(false);
  const [quiz, setQuiz] = useState(null); // null, or { kind: 'deck' | 'all' }
  const [quizSheet, setQuizSheet] = useState(false);
  const [countedToday, setCountedToday] = useState(() => readStreak().last === TODAY);
  const [deckSheet, setDeckSheet] = useState(false);
  const [showEn] = useEnglish();

  const deck = decks.find((item) => item.id === deckId);
  const deckLabel = deck ? deck.label : 'Tutte le carte';
  const allCards = useMemo(() => decks.flatMap((item) => item.cards.map((card) => ({ ...card, deckLabel: item.label, deckId: item.id }))), []);
  const cards = useMemo(
    () => (deckId === ALL_CARDS ? allCards : (deck ? deck.cards : []).map((card) => ({ ...card, deckLabel: deck.label, deckId }))),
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
  const isKnown = Boolean(card) && known.includes(card.it);

  useEffect(() => () => stopSpeech(), []);

  // The first card looked at each day counts for the streak on Progressi.
  const countDay = () => {
    if (countedToday) return;
    setCountedToday(true);
    try {
      countStudyDay();
    } catch {
      /* storage unavailable: study goes on without a streak */
    }
  };

  const flip = () => {
    countDay();
    setFlipped((value) => !value);
  };
  const next = () => {
    if (!cards.length) return;
    countDay();
    stopSpeech();
    setIndex((i) => (i + 1) % cards.length);
    setFlipped(false);
  };
  const previous = () => {
    if (!cards.length) return;
    stopSpeech();
    setIndex((i) => (i - 1 + cards.length) % cards.length);
    setFlipped(false);
  };

  // "La so" marks the word and moves on; pressed again on a known word, it unmarks it.
  const toggleKnown = () => {
    if (!card) return;
    if (isKnown) {
      setKnown((list) => list.filter((word) => word !== card.it));
      return;
    }
    setKnown((list) => [...new Set([...list, card.it])]);
    setTimeout(next, 350);
  };

  const startOver = () => {
    setKnown((list) => list.filter((word) => !cards.some((c) => c.it === word)));
    setIndex(0);
    setFlipped(false);
    window.history.back();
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

  const startQuiz = (kind) => {
    window.history.back();
    // The sheet's own "back" runs first; open the quiz right after it.
    setTimeout(() => setQuiz({ kind }), 60);
  };

  const speak = () => {
    stopSpeech();
    speakLine(card.it);
  };

  // Keyboard: arrows to browse, space to turn, K "la so".
  useEffect(() => {
    if (quiz) return undefined;
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const key = e.key || '';
      const tag = e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (key === 'ArrowRight') next();
      else if (key === 'ArrowLeft') previous();
      else if (key === ' ') {
        if (tag === 'BUTTON') return;
        e.preventDefault();
        flip();
      } else if (key.toLowerCase() === 'k') toggleKnown();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, cards.length, countedToday, quiz, isKnown]);

  const deckQuizCount = deckId === ALL_CARDS ? 0 : cards.length;

  return (
    <div className="im-fc v3">
      <div className="fc3-top">
        <button type="button" className="im-task-back" onClick={onBack} aria-label="Torna a Parole">
          <IconBack />
        </button>
        <h1>Carte</h1>
        <button type="button" className="fc3-deck" aria-haspopup="dialog" onClick={() => setDeckSheet(true)}>
          <span>{deckLabel}</span>
          <IconChevron size={16} />
        </button>
        <EnToggle />
      </div>
      <div className="im-fc-bar" aria-hidden="true">
        <div style={{ width: `${cards.length ? Math.min(100, ((index + 1) / cards.length) * 100) : 0}%` }} />
      </div>

      {card ? (
        <>
          <div className="im-fc-stage">
            <button type="button" className="im-fc-card" onClick={flip} aria-label={flipped ? `${card.en}. Gira la carta` : `${card.it}. Gira la carta`}>
              {/* Keyed by side, so turning the card replays the short turn animation. */}
              <CardFace
                key={flipped ? 'back' : 'front'}
                card={card}
                flipped={flipped}
                isPhraseCard={isPhraseCard}
                colour={colour}
                photo={photo}
                tint={tintFor(card.deckId)}
                showEn={showEn}
              />
            </button>
            <span className={`fc3-turn${onDark ? ' on-dark' : ''}`} aria-hidden="true">
              <IconTurn size={18} />
            </span>
            {canListen && (
              <div className={`im-fc-cardbar${onDark ? ' on-dark' : ''}`}>
                <button type="button" className="im-fc-listen" onClick={speak} disabled={!canSpeak}>
                  <span className="dot" aria-hidden="true">
                    <IconSpeaker size={16} />
                  </span>
                  {canSpeak ? 'Ascolta' : 'Audio non disponibile'}
                </button>
              </div>
            )}
            {/* Tells a screen reader what is on the other side once the card is turned. */}
            <span className="im-sr" aria-live="polite">
              {flipped ? card.en : ''}
            </span>
          </div>

          <div className="fc3-nav" role="group" aria-label="Sfoglia le carte">
            <button type="button" className="fc3-arrow" onClick={previous} aria-label="Carta precedente">
              <IconBack size={24} />
            </button>
            <button type="button" className={`fc3-know${isKnown ? ' on' : ''}`} aria-pressed={isKnown} onClick={toggleKnown}>
              <IconCheck size={20} /> La so
            </button>
            <button type="button" className="fc3-arrow" onClick={next} aria-label="Carta successiva">
              <IconChevron size={24} />
            </button>
          </div>
          <button type="button" className="fc3-quiz" onClick={() => setQuizSheet(true)}>
            Fai il quiz
          </button>
        </>
      ) : (
        <p className="im-note warn">Questo mazzo non c’è più: scegline un altro.</p>
      )}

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
          <button type="button" className="im-linkbtn subtle fc3-restart" onClick={startOver}>
            Ricomincia questo mazzo
          </button>
        </Sheet>
      )}

      {quizSheet && (
        <Sheet title="Quiz" onClose={() => setQuizSheet(false)}>
          {deckQuizCount > 0 && (
            <button type="button" className="fc3-qopt" onClick={() => startQuiz('deck')}>
              <i>{deckQuizCount}</i>
              <span>
                <b>Questo mazzo</b>
                <small>{deckLabel}</small>
              </span>
              <IconChevron size={20} />
            </button>
          )}
          <button type="button" className="fc3-qopt" onClick={() => startQuiz('all')}>
            <i>{ALL_QUIZ}</i>
            <span>
              <b>Tutte le carte</b>
              <small>{ALL_QUIZ} parole a caso da tutti i mazzi</small>
            </span>
            <IconChevron size={20} />
          </button>
        </Sheet>
      )}

      {quiz && quiz.kind === 'deck' && <DeckQuiz cards={cards} deckId={deckId} deckLabel={deckLabel} onClose={() => setQuiz(null)} />}
      {quiz && quiz.kind === 'all' && (
        <DeckQuiz cards={allCards} deckId="all-cards" deckLabel="Tutte le carte" limit={ALL_QUIZ} onClose={() => setQuiz(null)} />
      )}
    </div>
  );
}

// How many words the quiz on every deck asks.
const ALL_QUIZ = 20;
