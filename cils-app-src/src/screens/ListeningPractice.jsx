/*
 * Ascolto · Pratica (CILS A2): the recordings, each laid out like the exam
 * paper (screens/ExamChoice.jsx): questions first, two listens, hand in, then
 * what was right. A handed-in attempt is saved to the progress report.
 */
import { useState } from 'react';
import { recordAttempt } from '../app.js';
import items from '../data/listening-practice.json';
import { IconPlay } from '../shell/icons.jsx';
import { takeOpenRequest } from '../shell/resume.js';
import { examPace } from '../shell/timer.jsx';
import ExamChoice from './ExamChoice.jsx';

const TYPE_LABEL = { dialogo: 'Dialogo', annuncio: 'Annuncio', messaggio: 'Messaggio' };

// One of the app's scene photos for each recording.
const scene = (name) => `${import.meta.env.BASE_URL}img/scenes/${name}.webp`;
const PHOTO = {
  'l-treno': 'stazione',
  'l-bar': 'bar',
  'l-medico': 'medico',
  'l-super': 'supermercato',
  'l-amici': 'parco',
  'l-affitto': 'soggiorno',
  'l-negozio': 'strada',
  'l-comune': 'ufficio',
  'l-lavoro': 'ufficio',
  'l-meteo': 'parco',
  'l-ristorante': 'pizza',
  'l-farmacia': 'medico',
  'l-parrucchiere': 'strada',
  'l-corriere': 'soggiorno',
  'l-questura': 'ufficio',
  'l-prenotazione': 'camera',
  'l-luca': 'persona',
  'l-milano-lavoro': 'stazione',
  'l-marco-ristorante': 'pasta',
  'l-esame': 'telefono',
  'l-dentista': 'telefono',
  'l-idraulico': 'soggiorno',
};
const photoFor = (item) => scene(PHOTO[item.id] || 'stazione');

export default function ListeningPractice() {
  // Oggi's "Riprendi" asks for one recording: open it straight away.
  const [open, setOpen] = useState(() => {
    const asked = takeOpenRequest(items);
    return asked === -1 ? null : asked;
  });
  const count = items.length;
  const item = open === null ? null : items[open];

  return (
    <>
      <ul className="im-rows">
        {items.map((item, i) => (
          <li key={item.id}>
            <button type="button" className="im-row" onClick={() => setOpen(i)}>
              <img className="im-row-thumb" src={photoFor(item)} alt="" loading="lazy" />
              <span className="im-row-text">
                <b>{item.title}</b>
                <small>
                  {TYPE_LABEL[item.type]} · {item.questions.length} domande
                </small>
              </span>
              <span className="im-row-go" aria-hidden="true">
                <IconPlay size={18} />
              </span>
            </button>
          </li>
        ))}
      </ul>
      {item && (
        <ExamChoice
          item={item}
          kind="ascolto"
          photo={photoFor(item)}
          section="Ascolto"
          onClose={() => setOpen(null)}
          onNext={() => setOpen((open + 1) % count)}
          nextLabel="Avanti"
          resumeRoute="ascolto"
          timer={{ seconds: examPace('ascolto', 'A2'), what: 'questo ascolto' }}
          onDone={(score, total) => recordAttempt({ section: 'ascolto', taskId: item.id, score, max: total })}
        />
      )}
    </>
  );
}
