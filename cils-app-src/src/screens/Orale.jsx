/*
 * Orale, as a hub: each way to practise speaking has its own screen.
 *
 *   #orale               the hub: Produzione, Esaminatore AI, then the Guida
 *   #orale-produzione    the speaking tracks by theme (screens/Speaking.jsx)
 *   #orale-esaminatore   the role-plays with the AI examiner: two views, a short row each
 *   #orale-vita          Vita a Milano: drawn scenes you take part in (screens/Vita.jsx)
 *   #orale-guida         how the oral exam works
 *
 * The old addresses (#speaking, #esaminatore) lead to the same screens.
 */
import { useState } from 'react';
import { AiQuotaNote, Ha as examinerOn, Ua as SCENARIOS, eo as ExaminerChat, N as usePersistentState } from '../app.js';
import { EnToggle } from '../shell/english.jsx';
import { IconBack, IconChevron } from '../shell/icons.jsx';
import { TASK_COUNT, THEMES } from './Speaking.jsx';

const scene = (name) => `${import.meta.env.BASE_URL}img/scenes/${name}.jpg`;

// The hub's rows.
export const ORALE_ROWS = [
  {
    route: 'orale-produzione',
    photo: scene('presentarsi'),
    title: 'Produzione',
    en: 'Monologue',
    blurb: 'Parla 1–2 minuti su un tema, come nel monologo d’esame.',
    line: 'Parla 1–2 minuti su un tema',
    meta: `${TASK_COUNT} tracce · ${THEMES.length} temi`,
  },
  {
    route: 'orale-esaminatore',
    photo: scene('cortesia'),
    title: 'Esaminatore AI',
    en: 'Role-play',
    blurb: 'Una conversazione con l’esaminatore, poi il voto con i consigli.',
    line: 'Una conversazione, poi il voto',
    meta: `${SCENARIOS.length} situazioni`,
  },
  {
    route: 'orale-vita',
    photo: scene('duomo'),
    title: 'Vita a Milano',
    en: 'Life in Milan',
    line: 'Sette scene, dal taxi alla casa',
    meta: '7 scene',
  },
];

const GUIDE_ROW = {
  route: 'orale-guida',
  photo: scene('classe'),
  title: 'Guida',
  en: 'How it works',
  blurb: 'Come si svolge la prova, quanto dura, come si valuta.',
  line: 'Come si svolge la prova',
  meta: '5 minuti di lettura',
};

// One row: photo, name, one short line (the same rows as Prove).
function HubRow({ row, onGo }) {
  return (
    <li>
      <button type="button" className="pv-row" onClick={() => onGo(row.route)}>
        <img src={row.photo} alt="" />
        <span className="pv-t">
          <b>{row.title}</b>
          <small>{row.line || row.blurb}</small>
        </span>
        <span className="pv-go" aria-hidden="true">
          <IconChevron size={20} />
        </span>
      </button>
    </li>
  );
}

export function OraleHub({ onGo, extraRows = [] }) {
  return (
    <ul className="pv-rows">
      {[...ORALE_ROWS, ...extraRows, GUIDE_ROW].map((row) => (
        <HubRow key={row.route} row={row} onGo={onGo} />
      ))}
    </ul>
  );
}

/* ---------- Esaminatore AI: the photo for each situation ---------- */

const PHOTO = {
  presentazione: 'presentarsi',
  medico: 'medico',
  negozio: 'dialogo-abbigliamento',
  stazione: 'stazione',
  casa: 'dialogo-affitto',
  bar: 'dialogo-bar',
  strada: 'persona',
  posta: 'cortesia',
  vicino: 'dialogo-amici-piano',
  ristorante: 'dialogo-ristorante',
  farmacia: 'via-negozi',
  colloquio: 'colleghi',
  scuola: 'classe',
  telefono: 'telefono',
  banca: 'dialogo-comune',
  emergenza: 'strada',
  mercato: 'mercato',
  'colloquio-casa': 'famiglia',
  'colloquio-tempo': 'parco',
  'colloquio-citta': 'parco-fontana',
  'info-turista': 'dialogo-presentarsi',
  'segreteria-corso': 'biblioteca',
  'centro-impiego': 'municipio',
  'medico-base': 'dialogo-medico',
  'autobus-fermata': 'via-negozi',
  'prenotazione-medico': 'telefono',
  'centro-impiego-cv': 'ufficio',
  'ritardo-lavoro': 'colleghi',
  'scuola-guida': 'strada',
  'colloquio-preferiti': 'aperitivo',
};

/* ---------- Esaminatore AI: two views (seen at the exam, all), a short row per situation ---------- */

const EXAMINER_SEGMENTS = [
  { id: 'esame', label: 'Uscite all’esame', keep: (s) => Boolean(s.seen) },
  { id: 'tutte', label: 'Tutte', keep: () => true },
];

export function ExaminerHome({ onBack }) {
  const [segmentId, setSegmentId] = usePersistentState('es_segment', EXAMINER_SEGMENTS[0].id);
  const [openId, setOpenId] = useState(null);
  const open = SCENARIOS.find((s) => s.id === openId);
  const segment = EXAMINER_SEGMENTS.find((x) => x.id === segmentId) || EXAMINER_SEGMENTS[0];
  if (!examinerOn()) {
    return (
      <div className="im-page es2">
        <div className="fc3-top">
          <button type="button" className="im-task-back" onClick={onBack} aria-label="Torna a Orale">
            <IconBack />
          </button>
          <h1>Esaminatore AI</h1>
          <EnToggle />
        </div>
        <p className="im-note">Questa funzione richiede l’esaminatore AI, non attivo in questa versione.</p>
      </div>
    );
  }
  if (open) {
    return (
      <div className="im-page">
        <section className="card es-shell">
          <ExaminerChat key={open.id} scenario={open} onExit={() => setOpenId(null)} />
        </section>
      </div>
    );
  }
  return (
    <div className="im-page es2">
      <div className="fc3-top">
        <button type="button" className="im-task-back" onClick={onBack} aria-label="Torna a Orale">
          <IconBack />
        </button>
        <h1>Esaminatore AI</h1>
        <EnToggle />
      </div>
      <div className="im-seg2 gr-seg two" role="tablist" aria-label="Esaminatore AI">
        {EXAMINER_SEGMENTS.map((item) => (
          <button key={item.id} type="button" role="tab" aria-selected={item.id === segment.id} className={item.id === segment.id ? 'on' : ''} onClick={() => setSegmentId(item.id)}>
            {item.label}
          </button>
        ))}
      </div>
      <AiQuotaNote perSession={8} />
      <ul className="pv-rows es2-rows">
        {SCENARIOS.filter(segment.keep).map((s) => (
          <li key={s.id}>
            <button type="button" className="pv-row" onClick={() => setOpenId(s.id)}>
              <img src={scene(PHOTO[s.id] || 'cortesia')} alt="" loading="lazy" />
              <span className="pv-t">
                <b>{s.label}</b>
                <small>Parli con {s.persona.name}</small>
              </span>
              <span className="pv-go" aria-hidden="true">
                <IconChevron size={20} />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
