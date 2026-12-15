/*
 * Vita a Milano (Orale → Vita a Milano): seven drawn scenes of a newcomer's
 * life in Milan, from the taxi at the station to viewing a flat. Each one is a
 * short film you take part in: watch it first, or talk your way through it.
 *
 *   VitaHome   two segments (Il primo giorno, Il primo mese) with photo cards;
 *              a card asks who you are, then Parla tu or Guarda prima
 *   VitaFilm   the scene, above the tab bar (the film itself: vita/engine.js,
 *              loaded only now); then the marks, or the scene's words
 *
 * The scene follows your exam level: A1 and A2 play the A2 script, B1 and B2
 * the B1 one. Your replies are followed on the phone; the AI is asked only for
 * a question the scene does not expect, and once at the end for the marks.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { AiQuotaNote, Ai as aiOn, At as recordAttempt, Dt as readProgress, kt as profileOf, N as usePersistentState, be as createRecognizer, j as speakLine, M as stopSpeech, ye as canRecognise, chosenLevel, aiChat, aiJson } from '../app.js';
import { En, EnToggle, useEnglish } from '../shell/english.jsx';
import { IconBack } from '../shell/icons.jsx';
import { FACES } from '../vita/faces.js';
import { nextChapter, scriptLevel, VITA_BY_ID, VITA_CHAPTERS, VITA_SEGMENTS } from '../vita/chapters.js';
import Sheet from './Sheet.jsx';

const BASE = import.meta.env.BASE_URL;
const scene = (name) => `${BASE}img/scenes/${name}.webp`;
const loadEngine = () => import('../vita/engine.js');
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';

// One <audio> for every scene, unlocked by a tap: phones only let a page play
// sound that a tap started, and the film starts a moment after the tap.
let sharedPlayer = null;
function unlockedPlayer() {
  if (!sharedPlayer && typeof Audio !== 'undefined') sharedPlayer = new Audio();
  if (sharedPlayer) {
    try {
      sharedPlayer.src = SILENT;
      sharedPlayer.play().catch(() => {});
    } catch {
      /* no sound on this device: the scene still runs, a little faster */
    }
  }
  return sharedPlayer;
}

// The best marks so far for each scene (0 to 1), from the progress report: the
// scenes are the same for every exam, so whichever level they were filed under.
function bestScores() {
  const best = {};
  for (const attempt of profileOf(readProgress()).attempts || []) {
    if (attempt.section !== 'conversazione' || !String(attempt.taskId || '').startsWith('vita-') || !attempt.max) continue;
    const id = attempt.taskId.slice(5);
    const ratio = Math.min(1, attempt.score / attempt.max);
    if (!(best[id] >= ratio)) best[id] = ratio;
  }
  return best;
}

/* ---------- the list ---------- */

export function VitaHome({ level, onBack }) {
  const [segmentId, setSegmentId] = usePersistentState('vita_segment', VITA_SEGMENTS[0].id);
  const [g, setG] = usePersistentState('vita_who', 'f');
  const [asking, setAsking] = useState(null); // the scene whose card was tapped
  const [film, setFilm] = useState(null); // { id, mode }
  const [version, setVersion] = useState(0);
  const best = useMemo(bestScores, [version]);
  const segment = VITA_SEGMENTS.find((item) => item.id === segmentId) || VITA_SEGMENTS[0];
  const chapters = VITA_CHAPTERS.filter((c) => c.segment === segment.id);

  useEffect(() => {
    loadEngine(); // so the scene is ready by the time a card is tapped
  }, []);

  const start = (id, mode) => {
    unlockedPlayer();
    setAsking(null);
    setFilm({ id, mode });
  };

  return (
    <div className="im-page im-carte-page gr-home vm-home">
      <div className="fc3-top">
        <button type="button" className="im-task-back" onClick={onBack} aria-label="Torna a Orale">
          <IconBack />
        </button>
        <h1>Vita a Milano</h1>
        <EnToggle />
      </div>
      <div className="im-seg2 gr-seg two" role="tablist" aria-label="Vita a Milano">
        {VITA_SEGMENTS.map((item) => (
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
      <div className={`gr-cards vm-cards n${chapters.length}`}>
        {chapters.map((c) => (
          <button key={c.id} type="button" className="gr-card" onClick={() => setAsking(c.id)}>
            <img src={scene(c.photo)} alt="" />
            <span className="gr-card-t">
              <b>{c.title}</b>
              <En it={c.title} en={c.en} />
              <em>{c.line}</em>
              <span className="gr-bar" aria-hidden="true">
                <i style={{ width: `${Math.round((best[c.id] || 0) * 100)}%` }} />
              </span>
            </span>
          </button>
        ))}
      </div>
      {asking && (
        <Sheet title={VITA_BY_ID[asking].title} onClose={() => setAsking(null)}>
          <p className="vm-q">Chi sei?</p>
          <div className="vm-who" role="radiogroup" aria-label="Chi sei?">
            {[
              ['f', 'Ana'],
              ['m', 'Leo'],
            ].map(([key, name]) => (
              <button key={key} type="button" role="radio" aria-checked={g === key} className={g === key ? 'on' : ''} onClick={() => setG(key)}>
                <span className="vm-face" dangerouslySetInnerHTML={{ __html: FACES[key] }} />
                {name}
              </button>
            ))}
          </div>
          <div className="vm-cta">
            <button type="button" className="im-btn primary" onClick={() => start(asking, 'live')}>
              Parla tu
            </button>
            <button type="button" className="im-btn secondary" onClick={() => start(asking, 'demo')}>
              Guarda prima
            </button>
          </div>
          {/* Only until the first AI answer: "Le risposte vengono corrette online…" (marks work without the AI too). */}
          {aiOn() && <AiQuotaNote perSession={0} />}
        </Sheet>
      )}
      {film && (
        <VitaFilm
          key={`${film.id}-${film.mode}`}
          first={film}
          g={g}
          lvl={scriptLevel(level)}
          level={level}
          onClose={() => {
            setFilm(null);
            setVersion((v) => v + 1);
          }}
        />
      )}
    </div>
  );
}

/* ---------- the marks ---------- */

const STAR = (on) => (
  <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z" fill={on ? '#c99a2e' : '#e4dece'} />
  </svg>
);

// Without the AI: a count of what you said, and no corrections.
function basicMarks(mine, lvl, lines) {
  const words = mine.map((t) => t.split(/\s+/).filter(Boolean).length);
  const avg = words.reduce((a, b) => a + b, 0) / Math.max(1, words.length);
  const polite = (mine.join(' ').toLowerCase().match(/per favore|grazie|scusi|buongiorno|buonasera|arrivederci|per piacere/g) || []).length;
  const len = Math.max(1, Math.min(5, Math.round((avg / (lvl === 'A2' ? 4 : 8)) * 4)));
  const done = Math.min(5, 1 + Math.round((mine.length / Math.max(1, lines)) * 4));
  const overall = Math.max(1, Math.min(5, Math.round((len + Math.min(5, 2 + polite) + done) / 3)));
  return {
    overall,
    good_it: polite ? `Hai risposto ${mine.length} volte, con gentilezza.` : `Hai risposto ${mine.length} volte.`,
    good_en: polite ? `You answered ${mine.length} times, politely.` : `You answered ${mine.length} times.`,
    corrections: [],
    basic: true,
  };
}

// goal: the learner's own level (the scene's script is A2 or B1, the marks follow the learner).
async function markScene({ ep, lvl, npc, log, goal = lvl }) {
  const chapter = VITA_BY_ID[ep];
  const mine = log.filter((x) => x.who === 'P').map((x) => x.it);
  const lines = log.filter((x) => x.who === 'D').length;
  if (!aiOn()) return basicMarks(mine, lvl, lines);
  const script = log.map((x) => `${x.who === 'D' ? npc : 'Learner'}: ${x.it}`).join('\n');
  const prompt = `You are an examiner for Italian speaking exams (CILS, CELI, PLIDA). A learner preparing level ${goal} role-played ${chapter.me}, talking to ${chapter.role}. Assess ONLY the learner's lines, for level ${goal}: is each reply clear, right for the situation, polite (Lei), and correct for ${lvl}? Be encouraging, concrete and brief.

Transcript:
${script}

Return ONLY JSON:
{"overall": 1-5, "good_it": "one short sentence in simple Italian, speaking to the learner with tu, on what went well", "good_en": "the same sentence in English", "corrections": [up to two of {"said": the learner's exact words, "better": the improved Italian, "why": one short English reason}]}
If the learner made no real errors, a correction may instead show a more natural way to say one of their lines.`;
  try {
    const reply = await aiChat([{ role: 'user', content: prompt }], { temperature: 0.3, json: true, maxTokens: 500 });
    const j = aiJson(reply);
    if (!j || !j.overall) throw new Error('marks');
    const fixes = (Array.isArray(j.corrections) ? j.corrections : [])
      .filter((c) => c && typeof c.said === 'string' && typeof c.better === 'string' && c.said.trim() && c.better.trim())
      .slice(0, 2);
    return {
      overall: Math.max(1, Math.min(5, Math.round(Number(j.overall) || 3))),
      good_it: typeof j.good_it === 'string' ? j.good_it : '',
      good_en: typeof j.good_en === 'string' ? j.good_en : '',
      corrections: fixes.map((c) => ({ said: c.said.trim(), better: c.better.trim(), why: typeof c.why === 'string' ? c.why : '' })),
    };
  } catch {
    return basicMarks(mine, lvl, lines);
  }
}

/* ---------- the scene, above the tab bar ---------- */

function VitaFilm({ first, g, lvl, level, onClose }) {
  const [now, setNow] = useState({ ...first, run: 0 }); // the scene playing: id, mode, run
  const [phase, setPhase] = useState('film'); // film | marking | result | seen
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);
  const [en] = useEnglish();
  const hostRef = useRef(null);
  const filmRef = useRef(null);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const enRef = useRef(en);
  enRef.current = en;
  const chapter = VITA_BY_ID[now.id];

  // A step in the history: the phone's back button ends the scene (and gives
  // the marks, if you talked), then closes it.
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const step = `vita-${Date.now()}-${Math.random()}`;
    window.history.pushState({ imTask: step }, '');
    const onPop = (event) => {
      if (event.state && event.state.imTask === step) return; // a sheet above this one closed
      if (phaseRef.current === 'film' && filmRef.current && filmRef.current.end()) {
        window.history.pushState({ imTask: step }, ''); // stay, for the marks
        return;
      }
      onCloseRef.current();
    };
    window.addEventListener('popstate', onPop);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('popstate', onPop);
    };
  }, []);

  useEffect(() => {
    if (phase !== 'film') return undefined;
    let film = null;
    let cancelled = false;
    setProgress(0);
    loadEngine().then(({ createFilm }) => {
      if (cancelled || !hostRef.current) return;
      film = createFilm(hostRef.current, {
        ep: now.id,
        lvl,
        g,
        mode: now.mode,
        skipIntro: Boolean(now.again),
        base: BASE,
        en: enRef.current,
        player: sharedPlayer || unlockedPlayer(),
        listen: { supported: () => canRecognise(), create: ({ onUpdate, onEnd }) => createRecognizer({ lang: 'it-IT', onUpdate, onEnd }) },
        speak: (text, rate) => speakLine(text, { rate }),
        stopSpeak: () => stopSpeech(),
        ask: aiOn() ? (prompt) => aiChat([{ role: 'user', content: prompt }], { temperature: 0.4, json: true, maxTokens: 200 }) : null,
        onProgress: (f) => setProgress(f),
        onEnd: (end) => {
          if (end.mode === 'demo') {
            if (end.reason === 'end') setPhase('seen');
            return;
          }
          if (!end.turns) return;
          setPhase('marking');
          setProgress(1);
          markScene({ ...end, goal: level || end.lvl }).then((marks) => {
            recordAttempt({ level: chosenLevel(), section: 'conversazione', taskId: `vita-${end.ep}`, score: marks.overall * 2, max: 10 });
            setResult({ ...marks, ep: end.ep });
            setPhase((p) => (p === 'marking' ? 'result' : p));
          });
        },
      });
      filmRef.current = film;
    });
    return () => {
      cancelled = true;
      if (film) film.destroy();
      filmRef.current = null;
    };
  }, [phase, now, g, lvl]);

  useEffect(() => {
    if (filmRef.current) filmRef.current.setEnglish(en);
  }, [en]);

  // Rifai and Ora parla tu start at the first line; a new scene opens with its title.
  const play = (id, mode) => {
    unlockedPlayer();
    setResult(null);
    setNow((n) => ({ id, mode, run: n.run + 1, again: id === n.id }));
    setPhase('film');
  };
  const next = nextChapter(now.id);

  return (
    <section className={`im-task vf-layer ${phase}`} aria-label={chapter.title}>
      <div className="vf-top">
        <button type="button" className="im-task-back" onClick={() => window.history.back()} aria-label="Esci dalla scena">
          <IconBack />
        </button>
        {phase === 'film' ? (
          <span className="vf-prog" aria-hidden="true">
            <i style={{ width: `${Math.round(progress * 100)}%` }} />
          </span>
        ) : (
          <h1>{chapter.title}</h1>
        )}
        <EnToggle />
      </div>
      {phase === 'film' && <div className="vf-host" ref={hostRef} />}
      {(phase === 'marking' || phase === 'result') && (
        <div className="vf-end">
          <h2>Com’è andata?</h2>
          {phase === 'marking' || !result ? (
            <div className="vf-wait" role="status">
              <span className="vf-spin" aria-hidden="true" />
              Un momento…
            </div>
          ) : (
            <>
              <div className="vf-stars" role="img" aria-label={`${result.overall} su 5`}>
                {[1, 2, 3, 4, 5].map((i) => (
                  <span key={i}>{STAR(i <= result.overall)}</span>
                ))}
                <b>{result.overall} su 5</b>
              </div>
              {result.good_it && (
                <p className="vf-good">
                  {result.good_it}
                  <En it={result.good_it} en={result.good_en || undefined} />
                </p>
              )}
              {result.corrections.length > 0 && (
                <div className="vf-fix">
                  {result.corrections.map((c, i) => (
                    <div key={i}>
                      <p>
                        <s>{c.said}</s> <ins>{c.better}</ins>
                      </p>
                      {c.why && <small>{c.why}</small>}
                    </div>
                  ))}
                </div>
              )}
              <div className="vf-foot">
                <button type="button" className="im-btn secondary" onClick={() => play(now.id, 'live')}>
                  Rifai
                </button>
                {next ? (
                  <button type="button" className="im-btn primary" onClick={() => play(next.id, 'live')}>
                    {next.title}
                  </button>
                ) : (
                  <button type="button" className="im-btn primary" onClick={() => window.history.back()}>
                    Fine
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      )}
      {phase === 'seen' && <SceneWords ep={now.id} lvl={lvl} onTalk={() => play(now.id, 'live')} />}
    </section>
  );
}

// After watching: the scene's words, then your turn.
function SceneWords({ ep, lvl, onTalk }) {
  const [words, setWords] = useState([]);
  useEffect(() => {
    let live = true;
    loadEngine().then(({ vocabOf }) => live && setWords(vocabOf(ep, lvl)));
    return () => {
      live = false;
    };
  }, [ep, lvl]);
  return (
    <div className="vf-end">
      <h2>Le parole della scena</h2>
      <dl className="vf-words">
        {words.map(([it, en]) => (
          <div key={it}>
            <dt>{it}</dt>
            <dd>{en}</dd>
          </div>
        ))}
      </dl>
      <div className="vf-foot">
        <button type="button" className="im-btn primary" onClick={onTalk}>
          Ora parla tu
        </button>
      </div>
    </div>
  );
}
