/*
 * Orale, as a hub: each way to practise speaking has its own screen.
 *
 *   #orale               the hub: Produzione, Esaminatore AI, then the Guida
 *   #orale-produzione    the speaking tracks by theme (screens/Speaking.jsx)
 *   #orale-esaminatore   the role-plays with the AI examiner, as eight photo tiles
 *   #orale-esaminatore-<group>   one group's situations, a short row each
 *   #orale-vita          Vita a Milano: drawn scenes you take part in (screens/Vita.jsx)
 *   #orale-guida         how the oral exam works
 *
 * The old addresses (#speaking, #esaminatore) lead to the same screens.
 */
import { useEffect, useState } from 'react';
import { AiQuotaNote, Ha as examinerOn, Ua as SCENARIOS, eo as ExaminerChat } from '../app.js';
import { EnToggle } from '../shell/english.jsx';
import { IconBack, IconChevron } from '../shell/icons.jsx';
import { TASK_COUNT, THEMES } from './Speaking.jsx';

const scene = (name) => `${import.meta.env.BASE_URL}img/scenes/${name}.webp`;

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

// first: the chosen exam's own oral tasks (every exam but CILS A2); guide: CILS A2's Guida.
export function OraleHub({ onGo, extraRows = [], first = null, guide = true }) {
  return (
    <ul className="pv-rows">
      {[first, ...ORALE_ROWS, ...extraRows, guide && GUIDE_ROW].filter(Boolean).map((row) => (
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
  dentista: 'dialogo-medico',
  'iscrizione-esame': 'telefono',
  riscaldamento: 'soggiorno',
};

/* ---------- Esaminatore AI: eight photo tiles, each opening a short list ---------- */

// The thirty-three situations in eight groups of three to five, so no screen scrolls.
export const EXAMINER_GROUPS = [
  { id: 'te', title: 'Parlare di te', photo: 'presentarsi', ids: ['presentazione', 'colloquio-casa', 'colloquio-tempo', 'colloquio-citta', 'colloquio-preferiti'] },
  { id: 'salute', title: 'Salute', photo: 'dialogo-medico', ids: ['medico', 'medico-base', 'prenotazione-medico', 'farmacia', 'dentista'] },
  { id: 'lavoro', title: 'Lavoro', photo: 'colleghi', ids: ['colloquio', 'centro-impiego', 'centro-impiego-cv', 'ritardo-lavoro'] },
  { id: 'scuola', title: 'Scuola e corsi', photo: 'classe', ids: ['scuola', 'segreteria-corso', 'iscrizione-esame', 'scuola-guida'] },
  { id: 'giro', title: 'In giro', photo: 'stazione', ids: ['stazione', 'autobus-fermata', 'strada', 'info-turista'] },
  { id: 'negozi', title: 'Bar e negozi', photo: 'dialogo-bar', ids: ['bar', 'ristorante', 'mercato', 'negozio'] },
  { id: 'uffici', title: 'Uffici', photo: 'dialogo-comune', ids: ['posta', 'banca', 'telefono'] },
  { id: 'casa', title: 'Casa', photo: 'dialogo-affitto', ids: ['casa', 'vicino', 'riscaldamento', 'emergenza'] },
];
export const EXAMINER_GROUP_BY_ID = Object.fromEntries(EXAMINER_GROUPS.map((g) => [g.id, g]));

export function OraleTop({ title, onBack }) {
  return (
    <div className="fc3-top">
      <button type="button" className="im-task-back" onClick={onBack} aria-label="Indietro">
        <IconBack />
      </button>
      <h1>{title}</h1>
      <EnToggle />
    </div>
  );
}

export function ExaminerHome({ onBack, onOpen }) {
  if (!examinerOn()) {
    return (
      <div className="im-page es2">
        <OraleTop title="Esaminatore AI" onBack={onBack} />
        <p className="im-note">Questa funzione richiede l’esaminatore AI, non attivo in questa versione.</p>
      </div>
    );
  }
  return (
    <div className="im-page es2">
      <OraleTop title="Esaminatore AI" onBack={onBack} />
      <AiQuotaNote perSession={8} />
      <div className="or-tiles es2-tiles">
        {EXAMINER_GROUPS.map((g) => (
          <button key={g.id} type="button" className="im-tile" onClick={() => onOpen(g.id)}>
            <img src={scene(g.photo)} alt="" />
            <span className="im-scrim" aria-hidden="true" />
            <span className="im-tile-text">
              <b>{g.title}</b>
              <small>{g.ids.length} situazioni</small>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

// One group: a short row per situation; the ones seen in sample exams say so.
export function ExaminerGroup({ groupId, onBack }) {
  const group = EXAMINER_GROUP_BY_ID[groupId];
  const [openId, setOpenId] = useState(null);
  const open = SCENARIOS.find((s) => s.id === openId);
  // A conversation is one step in the history: the phone's back closes it and stays on this group.
  useEffect(() => {
    if (!openId) return undefined;
    const close = () => setOpenId(null);
    window.addEventListener('popstate', close);
    return () => window.removeEventListener('popstate', close);
  }, [openId]);
  const start = (id) => {
    window.history.pushState({ esChat: id }, '');
    setOpenId(id);
  };
  const exit = () => {
    if (window.history.state && window.history.state.esChat) window.history.back();
    else setOpenId(null);
  };
  if (!group) return null;
  if (open) {
    return (
      <div className="im-page">
        <section className="card es-shell">
          <ExaminerChat key={open.id} scenario={open} onExit={exit} />
        </section>
      </div>
    );
  }
  const list = group.ids.map((id) => SCENARIOS.find((s) => s.id === id)).filter(Boolean);
  return (
    <div className="im-page es2">
      <OraleTop title={group.title} onBack={onBack} />
      <AiQuotaNote perSession={8} />
      <ul className="pv-rows es2-rows">
        {list.map((s) => (
          <li key={s.id}>
            <button type="button" className="pv-row" onClick={() => start(s.id)}>
              <img src={scene(PHOTO[s.id] || 'cortesia')} alt="" loading="lazy" />
              <span className="pv-t">
                <b>{s.label}</b>
                <small>
                  Parli con {s.persona.name}
                  {s.seen ? <em> · uscita all’esame</em> : null}
                </small>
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
