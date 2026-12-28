/*
 * The Immersione shell: the frame every screen sits in.
 *
 *   bottom tab bar     Oggi · Prove · Parole · Esplora · Progressi
 *   photo headers      one photo per area, title and back button on top of it
 *   Oggi and Prove     written here; every other screen's content comes from app.js
 *   exam and level     chosen in src/exams/ExamPicker; CILS A2 keeps the original screens,
 *                      every other choice is drawn from src/exams/catalog.js
 *
 * Routing is the same #hash routing the app has always had (see useHashRoute).
 */
import { useEffect, useRef, useState } from 'react';
import {
  DailyExam,
  Dialogues,
  ExamSeries,
  ExamSimulation,
  ItalyExplorer,
  PracticeTest,
  Shadowing,
  SkillGuide,
  emptyPracticeAnswers,
  gateEnabled,
  getCoachSuggestions,
  getSpeechRate,
  hasVisitor,
  setSpeechRate,
  stopSpeech,
  useHashRoute,
  usePersistentState,
} from '../app.js';
import {
  IconBack,
  IconChevron,
  IconClock,
  IconExplore,
  IconPlay,
  IconProgress,
  IconTests,
  IconToday,
  IconWords,
} from './icons.jsx';
import { exercisesFor } from '../exams/bank.js';
import { openRequest, useResume } from './resume.js';
import { choiceLabel, markFor, resolveChoice } from '../exams/catalog.js';
import { grammarCard } from '../data/grammar-map.js';
import ExamPicker from '../exams/ExamPicker.jsx';
import ExamGuide, { ExamRow } from '../exams/ExamGuide.jsx';
import { finished, useDone } from '../exams/progress.js';
import { CostruisciDrill, CostruisciHub } from '../screens/Costruisci.jsx';
import { STAGE_BY_ID as COSTRUISCI_STAGES, STAGES as COSTRUISCI_ORDER } from '../exams/costruisci.js';
import Flashcards from '../screens/Flashcards.jsx';
import { GrammarCard, GrammarHome } from '../screens/Grammar.jsx';
import LevelPractice from '../screens/LevelPractice.jsx';
import ListeningPractice from '../screens/ListeningPractice.jsx';
import Phrases, { PhraseList, phraseGroup } from '../screens/Phrases.jsx';
import { TenseCompare, tenseSituation } from '../screens/Tempi.jsx';
import { Dizionario, Scopri, VisivoHome, VisivoRoom } from '../screens/ParoleTools.jsx';
import NumeriHome, { NumeriDrill, NumeriTopic, SpeakNumbers, TOPIC_BY_ID } from '../screens/Numeri.jsx';
import LessonTask from '../screens/Lesson.jsx';
import Reading from '../screens/Reading.jsx';
import { EXAMINER_GROUP_BY_ID, ExaminerGroup, ExaminerHome, OraleHub, OraleTop } from '../screens/Orale.jsx';
import { VitaHome } from '../screens/Vita.jsx';
import { ProgressHome } from '../screens/Progress.jsx';
import Speaking, { SpeakingThemes, THEME_BY_ID } from '../screens/Speaking.jsx';
import Writing from '../screens/Writing.jsx';
import { oggiGreeting } from './greetings.js';
import { PAROLE, PAROLE_BY_ID, PHOTOS, PROVE, PROVE_BY_ID, RESUME_PHOTO, TARGET_SECTION, tabFor } from './sections.js';
import Welcome from './Welcome.jsx';
import { En, EnToggle } from './english.jsx';

const TABS = [
  { id: 'home', label: 'Oggi', Icon: IconToday },
  { id: 'prove', label: 'Prove', Icon: IconTests },
  { id: 'vocabolario', label: 'Parole', Icon: IconWords },
  { id: 'explore', label: 'Esplora', Icon: IconExplore },
  { id: 'progressi', label: 'Progressi', Icon: IconProgress },
];

const SPEEDS = [
  { v: 0.75, l: 'Lento' },
  { v: 0.92, l: 'Normale' },
  { v: 1, l: 'Esame' },
  { v: 1.15, l: 'Veloce' },
];

/* ---------- small building blocks ---------- */

/*
 * The screens visited, so a back arrow can step back (like the phone's back
 * button) when the screen before was its parent, and otherwise go to the parent
 * in place, without leaving a loop in the history.
 */
function useTrail(route) {
  const trail = useRef([]);
  useEffect(() => {
    const t = trail.current;
    if (t.length > 1 && t[t.length - 2] === route) t.pop();
    else if (t[t.length - 1] !== route) t.push(route);
  }, [route]);
  const replace = (next) => {
    if (next === route) return;
    trail.current.pop();
    window.location.replace(`#${next}`);
  };
  const up = (parent) => {
    const t = trail.current;
    if (t.length > 1 && t[t.length - 2] === parent) window.history.back();
    else replace(parent);
  };
  return { up, replace };
}

// A row of tabs can be wider than the phone: keep the selected one in view.
function useActiveInView(dependency) {
  const rowRef = useRef(null);
  useEffect(() => {
    const active = rowRef.current && rowRef.current.querySelector('.on');
    if (active) active.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [dependency]);
  return rowRef;
}

function TabBar({ active, onGo }) {
  return (
    <nav className="im-tabbar" aria-label="Sezioni">
      {TABS.map(({ id, label, Icon }) => {
        const on = active === id;
        return (
          <a
            key={id}
            href={`#${id}`}
            className={`im-tab${on ? ' on' : ''}`}
            aria-current={on ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              onGo(id);
            }}
          >
            <i className="im-tab-mark" aria-hidden="true">
              <Icon size={21} />
            </i>
            <span>{label}</span>
          </a>
        );
      })}
    </nav>
  );
}

// Big page title for the five tab screens. On Oggi a greeting by name can take the title's place.
function PageTitle({ overline, title, aside, chip, greet }) {
  return (
    <header className={`im-pagetitle${greet ? ' greeting' : ''}`}>
      <div>
        {chip || <span className="im-overline">{overline}</span>}
        {greet ? (
          <div className="im-greet">
            <h1>{greet.title}</h1>
            <p>
              {greet.line}
              {greet.strong && (
                <>
                  {' '}
                  <b>{greet.strong}</b>
                </>
              )}
            </p>
            <En it={greet.strong ? `${greet.line} ${greet.strong}` : greet.line} />
          </div>
        ) : (
          <h1>{title}</h1>
        )}
      </div>
      {aside}
      <EnToggle className="im-en-title" />
    </header>
  );
}

// Photo header for a section reached from another screen.
// "compact" is the shorter header of a Parole tool; "tone" colours a header without a photo;
// "subtle" fades the photo almost away (same shape, for a screen with its own picture).
function PhotoHeader({ photo, tone, overline, title, blurb, onBack, backLabel, compact, subtle }) {
  const variant = `${compact ? ' compact' : ''}${subtle ? ' subtle' : ''}`;
  return (
    <header className={`im-photohead${variant}`} style={tone ? { background: tone } : undefined}>
      {photo && <img src={photo} alt="" />}
      <div className="im-scrim" aria-hidden="true" />
      {onBack && (
        <button type="button" className="im-round" onClick={onBack} aria-label={backLabel || 'Indietro'}>
          <IconBack />
        </button>
      )}
      <EnToggle className="on-photo" />
      <div className="im-photohead-text">
        {overline && <span className="im-overline on-photo">{overline}</span>}
        <h1>{title}</h1>
        {blurb && <p>{blurb}</p>}
      </div>
    </header>
  );
}

// `progress` (0 to 1) draws a thin line along the tile's bottom edge.
function PhotoTile({ photo, title, sub, onClick, wide, progress }) {
  return (
    <button type="button" className={`im-tile${wide ? ' wide' : ''}`} onClick={onClick}>
      <img src={photo} alt="" />
      <span className="im-scrim" aria-hidden="true" />
      <span className="im-tile-text">
        <b>{title}</b>
        {sub && <small>{sub}</small>}
      </span>
      {progress != null && (
        <span className="im-tile-bar" aria-hidden="true">
          <i style={{ width: `${Math.round(progress * 100)}%` }} />
        </span>
      )}
    </button>
  );
}

/* ---------- Oggi's big card: the exercise left half done, or the next one ---------- */

function TodayCard({ photo, title, line, progress, action, onClick }) {
  return (
    <button type="button" className="og-card" onClick={onClick}>
      {photo && <img className="og-card-img" src={photo} alt="" />}
      <b className="og-card-title">{title}</b>
      <En it={title} className="og-card-en" />
      {line && <small className="og-card-line">{line}</small>}
      {progress != null && (
        <span className="og-card-bar" aria-hidden="true">
          <i style={{ width: `${Math.max(4, Math.round(progress * 100))}%` }} />
        </span>
      )}
      <span className="og-card-go">
        <IconPlay size={18} /> {action}
      </span>
    </button>
  );
}

// The CILS A2 screens that save an exercise left half done.
const LEGACY_RESUME = ['ascolto', 'lettura'];

// The big card never shows the same photo as a tile below it.
const notATile = (photo, tiles, fallback) => (photo && !tiles.includes(photo) ? photo : fallback);

const resumeLine = (entry) => `${entry.section} · ${entry.answered} ${entry.answered === 1 ? 'domanda' : 'domande'} su ${entry.total}`;

// Back into the exercise left half done: its list opens it with your answers in place.
function openResume(entry, onGo) {
  openRequest(entry.id);
  if (LEGACY_RESUME.includes(entry.route)) {
    // A2 listening and reading live under the Pratica sub-tab of their section.
    try {
      localStorage.setItem(`hub_${entry.route}_tab`, JSON.stringify('pratica'));
    } catch {
      /* fine: the section opens on its first sub-tab */
    }
  }
  onGo(entry.route);
}

/*
 * Sub-tabs inside a section ("Pratica · Dialoghi · Shadowing · Guida").
 * Keeps the app's storage key (hub_<id>_tab), so links such as #dialogues,
 * which pre-select a sub-tab, keep working.
 */
function SubTabs({ id, tabs, variant = 'segmented', children }) {
  const [current, setCurrent] = usePersistentState(`hub_${id}_tab`, tabs[0].id);
  useEffect(() => {
    const sync = () => {
      try {
        const saved = JSON.parse(localStorage.getItem(`hub_${id}_tab`) || 'null');
        if (saved && tabs.some((t) => t.id === saved)) setCurrent(saved);
      } catch {
        /* storage unavailable: keep the current tab */
      }
    };
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, [id]);
  const active = tabs.find((t) => t.id === current) || tabs[0];
  const rowRef = useActiveInView(active.id);
  return (
    <div className="im-section-body">
      <div className={`im-subtabs ${variant}`} role="tablist" ref={rowRef}>
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={active.id === t.id}
            className={active.id === t.id ? 'on' : ''}
            onClick={() => {
              stopSpeech();
              setCurrent(t.id);
            }}
          >
            {t.label}
          </button>
        ))}
      </div>
      {children}
      <div className="im-content">{active.render()}</div>
    </div>
  );
}

function SpeedControl({ rate, onChange }) {
  return (
    <div className="im-speed">
      <span className="im-speed-label">
        <IconClock size={16} /> Velocità ascolto
      </span>
      <div className="im-speed-options" role="group" aria-label="Velocità ascolto">
        {SPEEDS.map((s) => {
          const on = Math.abs(rate - s.v) < 0.05;
          return (
            <button key={s.v} type="button" className={on ? 'on' : ''} aria-pressed={on} onClick={() => onChange(s.v)}>
              {s.l}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- the tab screens written for the new design ---------- */

// The exam and level being prepared; pressing it opens the picker.
function ExamChip({ label, onClick }) {
  return (
    <button type="button" className="im-examchip" onClick={onClick} aria-label={`${label}. Cambia esame o livello`}>
      {label}
      <IconChevron size={16} />
    </button>
  );
}

const scenePhoto = (name) => `${import.meta.env.BASE_URL}img/scenes/${name}.webp`;

// "Parte A · Lettura" is too long for a small tile: keep the last part.
const shortTitle = (paper) => paper.title.split(' · ').pop();

const paperRoute = (paper) => `p-${paper.id}`;
// Orale opens its hub (the exam's own tasks, Produzione, Esaminatore AI, Vita a Milano), every exam and level.
const paperGo = (paper) => (paper.skill === 'orale' ? 'orale' : paperRoute(paper));

// The papers Progressi draws a line for, the results that count for each, and the
// points they are marked on.
const SKILL_SECTIONS = { ascolto: ['ascolto'], lettura: ['lettura'], strutture: ['grammatica'], scrittura: ['scrittura'], orale: ['orale', 'conversazione'] };
const SKILL_LABEL = { ascolto: 'Ascolto', lettura: 'Lettura', strutture: 'Strutture', scrittura: 'Scrittura', orale: 'Orale' };
// A row's name has to fit its column: "Competenza linguistica" becomes "Strutture".
const rowLabel = (p) => (shortTitle(p).length <= 10 ? shortTitle(p) : SKILL_LABEL[p.skill] || shortTitle(p));
// CILS A2 Integrazione has four papers, and its own screens for each.
const A2_ROWS = [
  { id: 'ascolto', skill: 'ascolto', title: 'Ascolto', en: 'Listening', route: 'ascolto' },
  { id: 'lettura', skill: 'lettura', title: 'Lettura', en: 'Reading', route: 'lettura' },
  { id: 'scrittura', skill: 'scrittura', title: 'Scrittura', en: 'Writing', route: 'scrittura' },
  { id: 'orale', skill: 'orale', title: 'Orale', en: 'Speaking', route: 'orale' },
];

function progressExam(current, legacy) {
  const rows = legacy ? A2_ROWS : current.spec.papers.map((p) => ({ id: p.id, skill: p.skill, title: rowLabel(p), en: p.en, route: paperGo(p) }));
  return {
    level: current.level,
    papers: rows.map((r) => ({ ...r, sections: SKILL_SECTIONS[r.skill] || [r.skill], ...markFor(current.spec.score, r.skill) })),
  };
}

/* ---------- Oggi, Prove and Progressi for an exam drawn from the catalog ---------- */

function ExamOggi({ spec, level, chip, onGo }) {
  const done = useDone();
  const resume = useResume();
  // Start from the first paper that still has an exercise to do.
  const next = spec.papers.find((p) => exercisesFor(level, p.skill).some((x) => !finished(done[x.id]))) || spec.papers[0];
  const nextItems = exercisesFor(level, next.skill);
  const nextItem = nextItems.find((x) => !finished(done[x.id])) || nextItems[0];
  const nextDone = nextItems.filter((x) => finished(done[x.id])).length;
  // A half-done exercise of another level stays saved, but is not offered here.
  const resumePaper = resume && spec.papers.find((p) => exercisesFor(level, p.skill).some((x) => x.id === resume.id));
  const ownResume = resumePaper ? resume : null;
  const tiles = spec.papers.map((p) => p.photo);
  const [greet] = useState(() => oggiGreeting(next.skill));
  const startNext = () => {
    if (nextItem) openRequest(nextItem.id);
    onGo(paperRoute(next));
  };
  return (
    <div className="im-page im-oggi">
      <PageTitle chip={chip} title="Oggi" greet={greet} />
      {ownResume ? (
        <TodayCard
          photo={notATile(ownResume.photo, tiles, RESUME_PHOTO[resumePaper.skill])}
          title={ownResume.title}
          line={resumeLine(ownResume)}
          progress={ownResume.answered / (ownResume.total || 1)}
          action="Riprendi"
          onClick={() => openResume(ownResume, onGo)}
        />
      ) : (
        <TodayCard
          photo={notATile(nextItem && nextItem.photo && scenePhoto(nextItem.photo), tiles, RESUME_PHOTO[next.skill] || next.photo)}
          title={nextItem ? nextItem.title : next.title}
          line={`${shortTitle(next)} · ${nextDone} di ${nextItems.length} esercizi fatti`}
          progress={nextItems.length ? nextDone / nextItems.length : null}
          action="Inizia"
          onClick={startNext}
        />
      )}

      <div className="im-tile-row og-tiles">
        {spec.papers.map((p) => {
          const items = exercisesFor(level, p.skill);
          const doneCount = items.filter((x) => finished(done[x.id])).length;
          return (
            <PhotoTile
              key={p.id}
              photo={p.photo}
              title={shortTitle(p)}
              progress={items.length ? doneCount / items.length : null}
              onClick={() => onGo(paperGo(p))}
            />
          );
        })}
      </div>
    </div>
  );
}

// "3 prove · 30 min" shows as "30 min"; a detail that is not a time shows whole.
const paperTime = (paper) => {
  const last = paper.detail.split(' · ').pop();
  return /\d.*(min|ora|ore)/.test(last) ? last : paper.detail;
};

// The Concetti list: what serves every paper.
const CONCETTI = [
  { id: 'grammatica', title: 'Grammatica', sub: 'Le regole, un tema alla volta', photo: PHOTOS.classe },
  { id: 'carte', title: 'Parole', sub: 'Il lessico per temi', photo: PHOTOS.biblioteca },
  { id: 'frasi', title: 'Frasi', sub: 'Cosa dire in ogni situazione', photo: scenePhoto('dialogo-bar') },
];

// One row of Prove: photo, name, one short line, then a progress ring or an arrow.
function ProveRow({ photo, title, sub, progress, label, onClick }) {
  return (
    <li>
      <button type="button" className="pv-row" onClick={onClick} aria-label={label}>
        <img src={photo} alt="" />
        <span className="pv-t">
          <b>{title}</b>
          <small>{sub}</small>
        </span>
        {progress == null ? (
          <span className="pv-go" aria-hidden="true">
            <IconChevron size={20} />
          </span>
        ) : (
          <span className="pv-ring" style={{ '--p': `${Math.round(progress * 100)}%` }} aria-hidden="true" />
        )}
      </button>
    </li>
  );
}

// Prove: how the exam is marked (a row that opens the guide), then Esercizi (the papers) or Concetti (grammar, words, phrases).
function ProveFrame({ chip, score, onGuide, tab, onTab, children }) {
  return (
    <div className="im-page im-prove2">
      <PageTitle chip={chip} title="Prove" />
      <ExamRow score={score} onClick={onGuide} />
      <div className="im-seg2 two pv-seg" role="tablist" aria-label="Prove">
        {[
          ['esercizi', 'Esercizi'],
          ['concetti', 'Concetti'],
        ].map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => onTab(id)}>
            {label}
          </button>
        ))}
      </div>
      <ul className="pv-rows">{children}</ul>
    </div>
  );
}

function ExamProve({ spec, level, chip, onGo }) {
  const done = useDone();
  const [tab, setTab] = usePersistentState('prove_tab', 'esercizi');
  return (
    <ProveFrame chip={chip} score={spec.score} onGuide={() => onGo('esame-guida')} tab={tab} onTab={setTab}>
      {tab === 'concetti'
        ? CONCETTI.map((c) => <ProveRow key={c.id} photo={c.photo} title={c.title} sub={c.sub} onClick={() => onGo(c.id)} />)
        : spec.papers.map((p) => {
            const items = exercisesFor(level, p.skill);
            const doneCount = items.filter((x) => finished(done[x.id])).length;
            return (
              <ProveRow
                key={p.id}
                photo={p.photo}
                title={shortTitle(p)}
                sub={paperTime(p)}
                progress={items.length ? doneCount / items.length : null}
                label={`${p.title}, ${paperTime(p)}: ${doneCount} di ${items.length} esercizi fatti`}
                onClick={() => onGo(paperGo(p))}
              />
            );
          })}
    </ProveFrame>
  );
}

function Oggi({ onGo, chip }) {
  const suggestion = getCoachSuggestions()[0];
  const sectionId = (suggestion && TARGET_SECTION[suggestion.target]) || 'ascolto';
  const section = PROVE_BY_ID[sectionId];
  const resume = useResume();
  // Only the A2 listening and reading texts save a half-done exercise here.
  const ownResume = resume && LEGACY_RESUME.includes(resume.route) ? resume : null;
  const [greet] = useState(() => oggiGreeting(sectionId));
  return (
    <div className="im-page im-oggi">
      <PageTitle overline="CILS A2 · Integrazione" chip={chip} title="Oggi" greet={greet} />
      {ownResume ? (
        <TodayCard
          photo={notATile(ownResume.photo, PROVE.slice(0, 4).map((p) => p.photo), RESUME_PHOTO[ownResume.route])}
          title={ownResume.title}
          line={resumeLine(ownResume)}
          progress={ownResume.answered / (ownResume.total || 1)}
          action="Riprendi"
          onClick={() => openResume(ownResume, onGo)}
        />
      ) : (
        <TodayCard
          photo={RESUME_PHOTO[sectionId] || section.photo}
          title={suggestion ? suggestion.title : `Inizia da ${section.title}`}
          line={suggestion ? suggestion.reason : section.blurb}
          action="Inizia"
          onClick={() => onGo(suggestion ? suggestion.target : 'ascolto')}
        />
      )}

      <div className="im-tile-row og-tiles">
        {PROVE.slice(0, 4).map((p) => (
          <PhotoTile key={p.id} photo={p.photo} title={p.title} onClick={() => onGo(p.id)} />
        ))}
      </div>
    </div>
  );
}

// The whole exam with its timer: the sections one after the other, as on the day.
function SimulationStart({ onStart }) {
  return (
    // No photo: the section's own photo is right above it.
    <TodayCard
      title="Simulazione d’esame"
      line="Le sezioni una dopo l’altra, con il timer. L’audio si ascolta due volte."
      action="Inizia"
      onClick={onStart}
    />
  );
}

// CILS A2 keeps its own screens: the four papers, then the exam itself (simulation and tests).
function Prove({ onGo, chip, score }) {
  const [tab, setTab] = usePersistentState('prove_tab', 'esercizi');
  const rows =
    tab === 'concetti'
      ? CONCETTI.map((c) => ({ ...c, go: () => onGo(c.id) }))
      : ['ascolto', 'lettura', 'scrittura', 'orale', 'esame'].map((id) => {
          const p = PROVE_BY_ID[id];
          return { id, title: p.title, sub: id === 'esame' ? 'Simulazione e test completi' : p.en, photo: p.photo, go: () => onGo(id) };
        });
  return (
    <ProveFrame chip={chip} score={score} onGuide={() => onGo('esame-guida')} tab={tab} onTab={setTab}>
      {rows.map((r) => (
        <ProveRow key={r.id} photo={r.photo} title={r.title} sub={r.sub} onClick={r.go} />
      ))}
    </ProveFrame>
  );
}

// The Parole tab: one row per tool, like Prove. Each tool opens on its own
// screen, and the back arrow brings you back to this list.
const PAROLE_LINE = {
  carte: 'Le parole a mazzi, poi il quiz',
  costruisci: 'Dalle parole alle frasi',
  visivo: 'Tocca le cose nelle foto',
  frasi: 'Frasi pronte, da ascoltare',
  ref: 'Numeri, prezzi, ore e date',
  dict: 'Cerca una parola',
  scopri: 'Una tua foto, le sue parole',
};

function Parole({ onGo }) {
  return (
    <div className="im-page im-prove2 im-parole2">
      <PageTitle title="Parole" />
      <ul className="pv-rows">
        {PAROLE.map((tool) => (
          <ProveRow key={tool.id} photo={tool.photo} title={tool.title} sub={PAROLE_LINE[tool.id] || tool.en} onClick={() => onGo(tool.id)} />
        ))}
      </ul>
    </div>
  );
}

// One Parole tool on its own screen, under a short photo header. "subtle" keeps the
// header's shape but fades its photo, for a tool with its own picture (Carte's cards).

// The screens under Orale: their header and where their back arrow goes.
const ORALE_SCREENS = {
  'orale-produzione': {
    photo: `${import.meta.env.BASE_URL}img/scenes/presentarsi.webp`,
    overline: 'Monologue',
    title: 'Produzione',
    parent: 'orale',
    back: 'Torna a Orale',
  },
  'orale-esaminatore': {
    photo: `${import.meta.env.BASE_URL}img/scenes/cortesia.webp`,
    overline: 'Role-play',
    title: 'Esaminatore AI',
    parent: 'orale',
    back: 'Torna a Orale',
  },
  'orale-guida': {
    photo: PHOTOS.classe,
    overline: 'How it works',
    title: 'Guida all’orale',
    parent: 'orale',
    back: 'Torna a Orale',
  },
};

/* ---------- the app ---------- */

export default function App() {
  const [signedIn, setSignedIn] = useState(() => !gateEnabled() || hasVisitor());
  const [examOpen, setExamOpen] = useState(false);
  const [answers, setAnswers] = usePersistentState('pt_ans', emptyPracticeAnswers);
  const [graded, setGraded] = usePersistentState('pt_graded', false);
  const [route, go] = useHashRoute('home');
  const { up, replace } = useTrail(route);
  const [rate, setRate] = useState(getSpeechRate());
  const resultsRef = useRef(null);
  // Which exam and level: null until the first choice is made.
  const [choice, setChoice] = usePersistentState('exam_choice', null);
  const [picking, setPicking] = useState(false);
  // How the exam is marked, shown once right after a new exam or level is chosen.
  const [guideFirst, setGuideFirst] = useState(false);

  // Leaving a screen stops whatever was being read aloud, and starts the next one at the top.
  useEffect(() => {
    stopSpeech();
    window.scrollTo({ top: 0 });
  }, [route, examOpen, picking, guideFirst]);

  if (!signedIn) {
    return (
      <div className="im-app im-gate">
        <Welcome onDone={() => setSignedIn(true)} />
      </div>
    );
  }

  if (!choice || picking) {
    return (
      <div className="im-app">
        <ExamPicker
          current={choice}
          onPick={(picked) => {
            const changed = !choice || choice.exam !== picked.exam || choice.level !== picked.level;
            setChoice(picked);
            setPicking(false);
            if (changed) setGuideFirst(true);
            else go('prove');
          }}
          onClose={choice ? () => setPicking(false) : undefined}
        />
      </div>
    );
  }

  const current = resolveChoice(choice);
  const legacy = Boolean(current.spec.legacy);
  const chip = <ExamChip label={choiceLabel(current)} onClick={() => setPicking(true)} />;

  if (guideFirst) {
    return (
      <div className="im-app">
        <ExamGuide
          score={current.spec.score}
          onStart={() => {
            setGuideFirst(false);
            go('prove');
          }}
        />
      </div>
    );
  }

  const closeExam = () => {
    stopSpeech();
    setExamOpen(false);
  };

  if (examOpen) {
    return (
      <div className="im-app im-exam">
        <ExamSimulation ans={answers} setAns={setAnswers} onHome={closeExam} />
      </div>
    );
  }

  const startExam = () => {
    setAnswers(emptyPracticeAnswers());
    setGraded(false);
    setExamOpen(true);
  };
  const changeRate = (v) => {
    setRate(v);
    setSpeechRate(v);
  };
  const checkPractice = () => {
    setGraded(true);
    setTimeout(() => resultsRef.current && resultsRef.current.scrollIntoView({ behavior: 'smooth' }), 80);
  };

  const sectionTabs = {
    ascolto: [
      { id: 'pratica', label: 'Pratica', render: () => <ListeningPractice /> },
      { id: 'dialoghi', label: 'Dialoghi', render: () => <Dialogues /> },
      { id: 'shadowing', label: 'Shadowing', render: () => <Shadowing /> },
      { id: 'guida', label: 'Guida', render: () => <SkillGuide skillId="ascolto" onGo={go} /> },
    ],
    lettura: [
      { id: 'pratica', label: 'Lettura', render: () => <Reading /> },
      { id: 'guida', label: 'Guida', render: () => <SkillGuide skillId="lettura" onGo={go} /> },
    ],
    scrittura: [
      { id: 'pratica', label: 'Scrittura', render: () => <Writing /> },
      { id: 'guida', label: 'Guida', render: () => <SkillGuide skillId="scrittura" onGo={go} /> },
    ],
    esame: [
      // Four tabs, so the labels are short: they must fit side by side on a small phone.
      { id: 'simulazione', label: 'Simulazione', render: () => <SimulationStart onStart={startExam} /> },
      { id: 'serie', label: 'Serie', render: () => <ExamSeries onGo={go} /> },
      { id: 'daily', label: 'Daily', render: () => <DailyExam /> },
      {
        id: 'test',
        label: 'Test',
        render: () => (
          <PracticeTest
            graded={graded}
            setGraded={setGraded}
            ans={answers}
            setAns={setAnswers}
            resultsRef={resultsRef}
            checkPractice={checkPractice}
            home={() => go('prove')}
          />
        ),
      },
    ],
  };

  // A paper of the chosen exam, when it is not the original CILS A2.
  const paper = legacy ? null : current.spec.papers.find((p) => paperRoute(p) === route);
  const home = legacy ? <Oggi onGo={go} chip={chip} /> : <ExamOggi spec={current.spec} level={current.level} chip={chip} onGo={go} />;

  let screen;
  if (route === 'home') {
    screen = home;
  } else if (route === 'prove') {
    screen = legacy ? (
      <Prove onGo={go} chip={chip} score={current.spec.score} />
    ) : (
      <ExamProve spec={current.spec} level={current.level} chip={chip} onGo={go} />
    );
  } else if (route === 'esame-guida') {
    // How the exam is marked, opened again from Prove.
    screen = (
      <div className="im-page flush">
        <ExamGuide score={current.spec.score} onBack={() => up('prove')} />
      </div>
    );
  } else if (paper) {
    screen = (
      <div className="im-page flush">
        <PhotoHeader
          photo={paper.photo}
          overline={`${choiceLabel(current)} · ${paper.en}`}
          title={paper.title}
          blurb={paper.detail}
          onBack={() => up(paper.skill === 'orale' ? 'orale' : 'prove')}
          backLabel={paper.skill === 'orale' ? 'Torna all’orale' : 'Torna alle prove'}
        />
        <div className="im-section-body">
          <div className="im-content">
            <LevelPractice key={`${current.exam}-${current.level}-${paper.id}`} paper={paper} level={current.level} route={route} />
          </div>
        </div>
      </div>
    );
  } else if (route === 'orale') {
    const section = PROVE_BY_ID.orale;
    // Every exam and level: its own oral tasks first; the Guida describes the CILS A2 oral only.
    const oral = legacy ? null : current.spec.papers.find((p) => p.skill === 'orale');
    const first = oral && { route: paperRoute(oral), photo: `${import.meta.env.BASE_URL}img/scenes/classe.webp`, title: 'Prova d’esame', line: oral.detail };
    screen = (
      <div className="im-page flush">
        <PhotoHeader
          photo={section.photo}
          overline={section.en}
          title={oral ? oral.title : section.title}
          blurb={section.blurb}
          onBack={() => up('prove')}
          backLabel="Torna alle prove"
        />
        <div className="im-section-body">
          <div className="im-content">
            <OraleHub onGo={go} first={first} guide={!oral} />
          </div>
        </div>
      </div>
    );
  } else if (route === 'orale-esaminatore') {
    screen = <ExaminerHome onBack={() => up('orale')} onOpen={(id) => go(`orale-esaminatore-${id}`)} />;
  } else if (route.startsWith('orale-esaminatore-') && EXAMINER_GROUP_BY_ID[route.slice('orale-esaminatore-'.length)]) {
    const groupId = route.slice('orale-esaminatore-'.length);
    screen = <ExaminerGroup key={groupId} groupId={groupId} onBack={() => up('orale-esaminatore')} />;
  } else if (route === 'orale-vita') {
    // Vita a Milano: seven drawn scenes you take part in (screens/Vita.jsx).
    screen = <VitaHome level={current.level} onBack={() => up('orale')} />;
  } else if (ORALE_SCREENS[route] || route.startsWith('orale-produzione-')) {
    const theme = THEME_BY_ID[route.slice('orale-produzione-'.length)];
    const view = theme
      ? { photo: theme.photo, overline: 'Produzione · Monologue', title: theme.title, parent: 'orale-produzione', back: 'Torna ai temi' }
      : ORALE_SCREENS[route] || ORALE_SCREENS['orale-produzione'];
    const body = theme ? (
      <Speaking key={theme.id} themeId={theme.id} />
    ) : route === 'orale-guida' ? (
      <SkillGuide skillId="orale" onGo={go} />
    ) : (
      <SpeakingThemes onOpen={(id) => go(`orale-produzione-${id}`)} />
    );
    screen = (
      <div className="im-page or2">
        <OraleTop title={view.title} onBack={() => up(view.parent)} />
        {body}
      </div>
    );
  } else if (route === 'grammatica') {
    // Grammatica: three segments with three photo cards each (screens/Grammar.jsx).
    screen = <GrammarHome onOpen={(id) => go(`gr-${id}`)} onBack={() => up('prove')} />;
  } else if (route.startsWith('gr-') && grammarCard(route.slice(3))) {
    const card = grammarCard(route.slice(3));
    screen = <GrammarCard key={card.id} card={card} exam={current.exam} level={current.level} onBack={() => up('grammatica')} />;
  } else if (sectionTabs[route]) {
    const section = PROVE_BY_ID[route];
    const hasAudio = route === 'ascolto' || route === 'esame';
    screen = (
      <div className="im-page flush">
        <PhotoHeader
          photo={section.photo}
          overline={section.en}
          title={section.title}
          blurb={section.blurb}
          onBack={() => up('prove')}
          backLabel="Torna alle prove"
        />
        <SubTabs key={route} id={route} tabs={sectionTabs[route]}>
          {hasAudio && <SpeedControl rate={rate} onChange={changeRate} />}
        </SubTabs>
      </div>
    );
  } else if (route === 'vocabolario') {
    screen = <Parole onGo={go} />;
  } else if (PAROLE_BY_ID[route]) {
    // Every tool draws its own short top bar (back, title, EN), so it fits the screen.
    const back = () => up('vocabolario');
    const tools = {
      carte: () => (
        <div className="im-page im-carte-page">
          <Flashcards onBack={back} />
        </div>
      ),
      costruisci: () => (
        <CostruisciHub
          exam={current.exam}
          level={current.level}
          label={`${current.examInfo.name} ${current.level}`}
          onOpen={(id) => go(`costruisci-${id}`)}
          onBack={back}
        />
      ),
      visivo: () => <VisivoHome onOpen={(id) => go(`visivo-${id}`)} onBack={back} />,
      scopri: () => <Scopri onBack={back} />,
      frasi: () => <Phrases onOpen={(id) => go(`frasi-${id}`)} onBack={back} />,
      dict: () => <Dizionario onBack={back} />,
      ref: () => <NumeriHome onGo={go} onBack={back} />,
    };
    screen = tools[route]();
  } else if (route.startsWith('ref-')) {
    // Basi: a drill (#ref-ascolta, #ref-leggi, #ref-ascolta-prezzi to start on
    // prices, #ref-parla), a lesson (#ref-prezzi) or a topic (#ref-mesi).
    const id = route.slice(4);
    const [mode, kind] = id.split('-');
    screen =
      mode === 'ascolta' || mode === 'leggi' ? (
        <NumeriDrill key={id} mode={mode} kind={kind || 'numeri'} onBack={() => up('ref')} />
      ) : id === 'parla' ? (
        <SpeakNumbers key={id} onBack={() => up('ref')} />
      ) : TOPIC_BY_ID[id] && TOPIC_BY_ID[id].lesson ? (
        <>
          <NumeriHome onGo={go} onBack={() => up('vocabolario')} />
          <LessonTask
            key={id}
            lessonId={TOPIC_BY_ID[id].lesson}
            title={TOPIC_BY_ID[id].title}
            exam={current.exam}
            level={current.level}
            onPractice={() => go('ref-ascolta-prezzi')}
            onClose={() => up('ref')}
          />
        </>
      ) : TOPIC_BY_ID[id] ? (
        <NumeriTopic key={id} id={id} onBack={() => up('ref')} />
      ) : (
        <NumeriHome onGo={go} onBack={() => up('vocabolario')} />
      );
  } else if (route.startsWith('frasi-tempo-') && tenseSituation(route.slice(12))) {
    // Frasi · Tempi: one sentence in the five tenses.
    const situation = tenseSituation(route.slice(12));
    screen = <TenseCompare key={situation.id} situation={situation} onBack={() => up('frasi')} />;
  } else if (route.startsWith('frasi-')) {
    // A phrase group; an address of a group that no longer exists shows all the groups.
    const group = phraseGroup(route.slice(6));
    screen = group ? (
      <PhraseList key={group.id} group={group} onBack={() => up('frasi')} />
    ) : (
      <Phrases onOpen={(id) => replace(`frasi-${id}`)} onBack={() => up('vocabolario')} />
    );
  } else if (route.startsWith('costruisci-')) {
    // One Costruisci stage; Avanti at the end opens the next one, the last goes back to the hub.
    const stage = COSTRUISCI_STAGES[route.slice(11)] ? route.slice(11) : null;
    const nextStage = COSTRUISCI_ORDER[COSTRUISCI_ORDER.findIndex((s) => s.id === stage) + 1];
    screen = stage ? (
      <CostruisciDrill
        key={`${stage}-${current.exam}-${current.level}`}
        exam={current.exam}
        level={current.level}
        stage={stage}
        onBack={() => up('costruisci')}
        onForward={() => (nextStage ? replace(`costruisci-${nextStage.id}`) : up('costruisci'))}
      />
    ) : (
      <CostruisciHub
        exam={current.exam}
        level={current.level}
        label={`${current.examInfo.name} ${current.level}`}
        onOpen={(id) => replace(`costruisci-${id}`)}
        onBack={() => up('vocabolario')}
      />
    );
  } else if (route.startsWith('visivo-')) {
    // One room of Visivo. Its own arrow goes back to the rooms.
    screen = <VisivoRoom sceneId={route.slice(7)} onScene={(id) => (id ? replace(`visivo-${id}`) : up('visivo'))} onBack={() => up('visivo')} />;
  } else if (route === 'explore') {
    screen = (
      <div className="im-page flush im-explore">
        <PhotoHeader
          photo={PHOTOS.toscana}
          overline="Italy Explorer"
          title="Esplora l’Italia"
          blurb="Scegli una regione: ascolti una storia in italiano e rispondi alle domande."
        />
        <div className="im-section-body">
          <div className="im-content">
            <ItalyExplorer />
          </div>
        </div>
      </div>
    );
  } else if (route === 'progressi') {
    screen = <ProgressHome exam={progressExam(current, legacy)} chip={chip} onGo={go} />;
  } else {
    // An address the app does not know: show home rather than a blank page.
    screen = home;
  }

  return (
    <div className="im-app">
      <main className="im-main">{screen}</main>
      <TabBar active={tabFor(route)} onGo={go} />
    </div>
  );
}
