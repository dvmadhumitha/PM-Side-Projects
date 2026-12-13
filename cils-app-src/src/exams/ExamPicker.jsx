/*
 * Choosing what to prepare for, in two short screens:
 *   1. the three exams in a few lines, and which level is for what;
 *   2. exam and level together, while the certificate fills in.
 * The first screen shows once, right after the welcome. From the chip on Oggi
 * and Prove the picker opens straight on the second. Everything on it comes
 * from catalog.js, apart from the one line per exam below.
 */
import { useEffect, useState } from 'react';
import { En, EnToggle } from '../shell/english.jsx';
import { firstName } from '../shell/greetings.js';
import { IconBack } from '../shell/icons.jsx';
import { EXAMS, EXAM_BY_ID, LEVELS } from './catalog.js';
import Certificate from './Certificate.jsx';
import { ITALY, ITALY_PATH } from './italy-map.js';

// Each exam in one short line, from its pass rule in catalog.js.
const LINE = {
  cils: '5 prove, tutte da superare',
  celi: 'Scritto e orale, due soglie',
  plida: '4 abilità, 18 su 30 in ognuna',
};

// Where each exam comes from, written beside its pin (viewBox units of italy-map.js).
const CITY = {
  cils: { name: 'Siena', dx: -4.5, dy: 1.6, anchor: 'end' },
  celi: { name: 'Perugia', dx: 4.5, dy: 1.6, anchor: 'start' },
  plida: { name: 'Roma', dx: 4.5, dy: 1.8, anchor: 'start' },
};

// What the law asks for: A2 for the EU long-term permit, B1 for citizenship.
const NEED = { A2: 'permesso', B1: 'cittadinanza' };

const TITLE = 'Tre esami, lo stesso valore';

export default function ExamPicker({ current, onPick, onClose }) {
  const [step, setStep] = useState(current ? 'choose' : 'about');
  const [examId, setExamId] = useState(current ? current.exam : EXAMS[0].id);
  const [level, setLevel] = useState(current ? current.level : null);
  const exam = EXAM_BY_ID[examId] || EXAMS[0];
  // The certificate carries the name; it writes itself only the first time it shows.
  const [certName] = useState(firstName);
  const [intro] = useState({ played: false });
  useEffect(() => {
    if (certName && step === 'choose') intro.played = true;
  });

  if (step === 'about') {
    return (
      <div className="im-pick xp">
        <div className="im-pick-column xp-column">
          <div className="xp-top">
            <span className="im-task-fill" />
            <EnToggle />
          </div>
          <h1 className="xp-h1">
            Tre esami,
            <br />
            lo stesso valore
          </h1>
          <En it={TITLE} />
          {/* Where each exam comes from: Siena, Perugia, Rome. The pins pop in once. */}
          <svg className="xp-italy" viewBox={`-14 0 ${ITALY.w + 28} ${ITALY.h}`} aria-hidden="true">
            <path className="xp-land" d={ITALY_PATH} />
            {EXAMS.map((e, i) => {
              const [x, y] = ITALY.pins[e.id] || [0, 0];
              const city = CITY[e.id];
              return (
                <g key={e.id} className={`xp-pin ${e.id}`} style={{ '--i': i }}>
                  <circle className="ring" cx={x} cy={y} r="2.4" />
                  <circle className="dot" cx={x} cy={y} r="2.4" />
                  {city && (
                    <text x={x + city.dx} y={y + city.dy} textAnchor={city.anchor}>
                      {city.name}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
          <ul className="xp-exams">
            {EXAMS.map((e, i) => (
              <li key={e.id} className={e.id} style={{ '--i': i }}>
                <b>
                  <i className="xp-dot" aria-hidden="true" />
                  {e.name}
                </b>
                <span>{LINE[e.id]}</span>
              </li>
            ))}
          </ul>
          <div className="xp-need">
            <div>
              <b>A2</b>
              <span>Permesso UE di lungo periodo</span>
            </div>
            <div>
              <b>B1</b>
              <span>Cittadinanza italiana</span>
            </div>
          </div>
          <button type="button" className="im-btn primary xp-go" onClick={() => setStep('choose')}>
            Avanti
          </button>
        </div>
      </div>
    );
  }

  const levels = LEVELS.filter((l) => exam.levels[l]);
  return (
    <div className="im-pick xp">
      <div className="im-pick-column xp-column">
        <div className="xp-top">
          <button
            type="button"
            className="im-task-back"
            onClick={current && onClose ? onClose : () => setStep('about')}
            aria-label={current ? 'Chiudi senza cambiare' : 'Indietro'}
          >
            <IconBack />
          </button>
          <span className="im-task-fill" />
          <EnToggle />
        </div>
        <h1 className="xp-h1 choose">
          Scegli esame
          <br />e livello
        </h1>
        <En it="Scegli esame e livello" />
        {certName && <Certificate name={certName} exam={exam.name} level={level} intro={!intro.played} />}
        <div className="im-seg2 xp-exam" role="radiogroup" aria-label="Esame">
          {EXAMS.map((e) => {
            const on = e.id === exam.id;
            return (
              <button
                key={e.id}
                type="button"
                role="radio"
                aria-checked={on}
                className={on ? 'on' : ''}
                onClick={() => {
                  setExamId(e.id);
                  if (level && !e.levels[level]) setLevel(null);
                }}
              >
                {e.name}
              </button>
            );
          })}
        </div>
        <div className="xp-levels" role="radiogroup" aria-label="Livello">
          {levels.map((l) => {
            const on = level === l;
            return (
              <button key={l} type="button" role="radio" aria-checked={on} className={on ? 'on' : ''} onClick={() => setLevel(l)}>
                {l}
                {NEED[l] && <small>{NEED[l]}</small>}
              </button>
            );
          })}
        </div>
        <button type="button" className="im-btn primary xp-go" disabled={!level} onClick={() => onPick({ exam: exam.id, level })}>
          Inizia
        </button>
      </div>
    </div>
  );
}
