/*
 * Orale, as a hub: each way to practise speaking has its own screen.
 *
 *   #orale               the hub: Produzione, Esaminatore AI, then the Guida
 *   #orale-produzione    the speaking tracks by theme (screens/Speaking.jsx)
 *   #orale-esaminatore   the role-plays with the AI examiner, as photo cards
 *   #orale-vita          Vita a Milano: drawn scenes you take part in (screens/Vita.jsx)
 *   #orale-guida         how the oral exam works
 *
 * The old addresses (#speaking, #esaminatore) lead to the same screens.
 */
import { useState } from 'react';
import { AiQuotaNote, Ha as examinerOn, Ua as SCENARIOS, eo as ExaminerChat } from '../app.js';
import { IconChevron } from '../shell/icons.jsx';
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

/* ---------- Esaminatore AI: one photo card per situation ---------- */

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

const SERVICES = [
  'medico',
  'stazione',
  'posta',
  'farmacia',
  'telefono',
  'banca',
  'emergenza',
  'info-turista',
  'segreteria-corso',
  'medico-base',
  'autobus-fermata',
  'prenotazione-medico',
  'scuola-guida',
];
const WORK = ['colloquio', 'centro-impiego', 'centro-impiego-cv', 'ritardo-lavoro'];

const FILTERS = [
  { id: 'tutte', label: 'Tutte', keep: () => true },
  { id: 'esame', label: 'Uscite all’esame', keep: (s) => Boolean(s.seen) },
  { id: 'servizi', label: 'Servizi', keep: (s) => SERVICES.includes(s.id) },
  { id: 'lavoro', label: 'Lavoro', keep: (s) => WORK.includes(s.id) },
];

function frequency(s) {
  if (s.seen) return `Uscita in ${s.seen} ${s.seen === 1 ? 'esame campione' : 'esami campione'}`;
  if (s.freq >= 3) return 'Molto frequente all’esame';
  if (s.freq === 2) return 'Frequente all’esame';
  return null;
}

function ScenarioCard({ s, onStart }) {
  const freq = frequency(s);
  return (
    <article className="es-photo-card">
      <img src={scene(PHOTO[s.id] || 'cortesia')} alt="" loading="lazy" />
      <div className="body">
        <h3>{s.label}</h3>
        <p className="en">{s.en}</p>
        <p className="with">
          Parli con <b>{s.persona.name}</b>
        </p>
        <div className="row">
          <span className="pills">
            {freq && <span className="freq">{freq}</span>}
            {s.lead === 'user' && <span className="freq lead">Fai tu le domande</span>}
          </span>
          <button type="button" className="btn primary sm" onClick={() => onStart(s.id)} aria-label={`Inizia: ${s.label}`}>
            Inizia →
          </button>
        </div>
      </div>
    </article>
  );
}

export function Examiner() {
  const [filter, setFilter] = useState('tutte');
  const [openId, setOpenId] = useState(null);
  const open = SCENARIOS.find((s) => s.id === openId);

  if (!examinerOn()) {
    return <p className="im-note">Questa funzione richiede l’esaminatore AI, non attivo in questa versione.</p>;
  }
  if (open) {
    return (
      <section className="card es-shell">
        <ExaminerChat
          key={open.id}
          scenario={open}
          onExit={() => {
            setOpenId(null);
            window.scrollTo({ top: 0 });
          }}
        />
      </section>
    );
  }
  const keep = FILTERS.find((f) => f.id === filter).keep;
  return (
    <>
      <p className="or-intro">
        Come nella prova orale CILS: scegli una situazione, parla con l’esaminatore a voce, e alla fine ricevi una valutazione con consigli per
        migliorare.
      </p>
      <AiQuotaNote perSession={8} />
      <div className="im-pills or-filter" role="group" aria-label="Situazioni">
        {FILTERS.map((f) => (
          <button key={f.id} type="button" className={filter === f.id ? 'on' : ''} aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
            {f.label}
          </button>
        ))}
      </div>
      {SCENARIOS.filter(keep).map((s) => (
        <ScenarioCard
          key={s.id}
          s={s}
          onStart={(id) => {
            setOpenId(id);
            window.scrollTo({ top: 0 });
          }}
        />
      ))}
    </>
  );
}
