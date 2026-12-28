/*
 * One exercise of Ascolto, Lettura or Analisi, laid out like the exam paper.
 *
 *   - Every question is on the screen from the start, so you can read them
 *     before the recording, as the exam booklet allows.
 *   - The recording plays twice, as at the exam.
 *   - One question is open at a time; answering it opens the next.
 *   - "Consegna" appears when everything is answered; right and wrong show
 *     only after that.
 *   - Reading: the text and the questions are two views of the same task.
 *
 * Answers are saved as you go, so Oggi's "Riprendi" can bring you back.
 * Used by the CILS A2 listening (ListeningPractice) and by the papers of
 * every other exam (LevelPractice).
 */
import { useEffect, useRef, useState } from 'react';
import { getDialogueVoices, getSpeechRate, getSpeechToken, isSpeechSupported, pause, speakLine, stopSpeech } from '../app.js';
import { ScoreLine } from '../shell/celebrate.jsx';
import { En } from '../shell/english.jsx';
import { IconPause, IconPlay } from '../shell/icons.jsx';
import { clearResume, readResume, saveResume } from '../shell/resume.js';
import Sheet from './Sheet.jsx';
import TaskScreen from './TaskScreen.jsx';
import TriesChip from './Tries.jsx';

const LISTENS = 2;

/* ---------- the recording, twice ---------- */

function useRecording(lines, resetKey) {
  const [playing, setPlaying] = useState(false);
  const [plays, setPlays] = useState(0);
  const [at, setAt] = useState(0);

  useEffect(() => {
    stopSpeech();
    setPlaying(false);
    setPlays(0);
    setAt(0);
    return () => stopSpeech();
  }, [resetKey]);

  async function play() {
    if (playing || plays >= LISTENS || !isSpeechSupported()) return;
    stopSpeech();
    const token = getSpeechToken();
    const rate = getSpeechRate() || 0.92;
    setPlaying(true);
    setPlays((n) => n + 1); // as at the exam, a listen counts once it starts
    setAt(0);
    const [voiceA, voiceB] = getDialogueVoices();
    let spoken = 0;
    for (const line of lines) {
      if (token !== getSpeechToken()) break;
      const options =
        line.s === 'B'
          ? { rate, voice: voiceB.voice, pitch: voiceB.pitch }
          : line.s === 'A'
            ? { rate, voice: voiceA.voice, pitch: voiceA.pitch }
            : { rate };
      await speakLine(line.it, options);
      spoken += 1;
      if (token === getSpeechToken()) setAt(spoken);
      await pause(line.s === 'V' ? 250 : 450);
    }
    if (token === getSpeechToken()) setPlaying(false);
  }

  const stop = () => {
    stopSpeech();
    setPlaying(false);
  };

  return { playing, plays, at, total: lines.length, play, stop, left: LISTENS - plays };
}

function AudioCard({ rec }) {
  const canSpeak = isSpeechSupported();
  const used = rec.left <= 0 && !rec.playing;
  const progress = rec.playing || rec.plays > 0 ? Math.round((100 * rec.at) / Math.max(1, rec.total)) : 0;
  return (
    <>
      <div className="ex-audio">
        <button
          type="button"
          className={`ex-play${rec.playing ? ' on' : ''}${used ? ' used' : ''}`}
          onClick={rec.playing ? rec.stop : rec.play}
          disabled={!canSpeak || used}
          aria-label={rec.playing ? 'Ferma' : used ? 'Ascoltato due volte' : rec.plays === 0 ? 'Ascolta' : 'Ascolta di nuovo'}
        >
          {rec.playing ? <IconPause size={24} /> : <IconPlay size={24} />}
        </button>
        <div className="ex-audio-mid">
          <span className="ex-line">
            <i style={{ width: `${progress}%` }} />
          </span>
          <span className="ex-listens" aria-label={`Ascolti: ${rec.plays} di ${LISTENS}`}>
            {Array.from({ length: LISTENS }, (_, i) => (
              <i key={i} className={i < rec.plays ? 'on' : ''} />
            ))}
          </span>
        </div>
      </div>
      {!canSpeak && <p className="im-note warn">Questo dispositivo non può leggere il testo ad alta voce.</p>}
    </>
  );
}

/* ---------- the questions, one open at a time ---------- */

function QuestionList({ questions, answers, open, checked, onOpen, onPick }) {
  const listRef = useRef(null);
  // The question that opens is brought into view if it is off screen (short phones).
  useEffect(() => {
    if (open == null || !listRef.current) return;
    const row = listRef.current.children[open];
    if (row && row.scrollIntoView) row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [open]);
  return (
    <div className="ex-qs" ref={listRef}>
      {questions.map((q, i) => {
        const picked = answers[i];
        const isOpen = !checked && open === i;
        const right = checked && picked === q.a;
        const state = checked ? (right ? ' ok' : ' ko') : isOpen ? ' open' : picked != null ? ' done' : '';
        return (
          <div key={i} className={`ex-q${state}`}>
            <button type="button" className="ex-q-head" onClick={() => onOpen(isOpen ? null : i)} disabled={checked} aria-expanded={isOpen}>
              <b aria-hidden="true">{i + 1}</b>
              <span className="ex-q-text">
                {q.q}
                <En it={q.q} />
              </span>
            </button>
            {!isOpen && picked != null && (
              <span className={`ex-pick${checked && !right ? ' ko' : ''}`}>
                {q.opts[picked]}
                {checked && !right && <span className="im-sr"> (sbagliata)</span>}
              </span>
            )}
            {checked && !right && <span className="ex-right">{q.opts[q.a]}</span>}
            {isOpen && (
              <div className="ex-opts" role="group" aria-label={q.q}>
                {q.opts.map((option, oi) => (
                  <button key={oi} type="button" className={picked === oi ? 'on' : ''} aria-pressed={picked === oi} onClick={() => onPick(i, oi)}>
                    {option}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

const firstEmpty = (questions, answers, after = -1) => {
  const later = questions.findIndex((_, k) => k > after && answers[k] == null);
  if (later !== -1) return later;
  const any = questions.findIndex((_, k) => answers[k] == null);
  return any === -1 ? null : any;
};

/* ---------- the exercise ---------- */

export default function ExamChoice({ item, kind, photo, section, onClose, onNext, nextLabel, timer, onDone, resumeRoute, closeLabel }) {
  const savedFor = (id) => {
    const saved = readResume();
    return saved && saved.id === id && saved.answers ? saved.answers : {};
  };
  const [answers, setAnswers] = useState(() => savedFor(item.id));
  const [open, setOpen] = useState(() => firstEmpty(item.questions, savedFor(item.id)));
  const [checked, setChecked] = useState(false);
  const [view, setView] = useState(kind === 'lettura' && !Object.keys(savedFor(item.id)).length ? 'testo' : 'domande');
  const [showScript, setShowScript] = useState(false);
  const rec = useRecording(item.lines || [], item.id);

  // Another exercise in the same frame starts fresh (or where it was left).
  useEffect(() => {
    const saved = savedFor(item.id);
    setAnswers(saved);
    setOpen(firstEmpty(item.questions, saved));
    setChecked(false);
    setView(kind === 'lettura' && !Object.keys(saved).length ? 'testo' : 'domande');
    setShowScript(false);
  }, [item.id]);

  const total = item.questions.length;
  const allAnswered = item.questions.every((_, i) => answers[i] != null);
  const score = item.questions.filter((q, i) => answers[i] === q.a).length;

  const pick = (qi, oi) => {
    const next = { ...answers, [qi]: oi };
    setAnswers(next);
    setOpen(firstEmpty(item.questions, next, qi));
    saveResume({ id: item.id, route: resumeRoute, title: item.title, photo, section, answered: Object.keys(next).length, total, answers: next });
  };

  const handIn = () => {
    rec.stop();
    setChecked(true);
    setOpen(null);
    setView('domande');
    clearResume(item.id);
    onDone(score, total);
  };

  const retry = () => {
    setAnswers({});
    setChecked(false);
    setOpen(0);
  };

  let footer = null;
  if (checked) {
    footer = (
      <>
        <button type="button" className="im-btn secondary" onClick={retry}>
          Riprova
        </button>
        <button type="button" className="im-btn primary" onClick={onNext}>
          {nextLabel}
        </button>
      </>
    );
  } else if (kind === 'lettura' && view === 'testo') {
    footer = (
      <button type="button" className="im-btn primary" onClick={() => setView('domande')}>
        Vai alle domande
      </button>
    );
  } else if (allAnswered) {
    footer = (
      <button type="button" className="im-btn primary" onClick={handIn}>
        Consegna
      </button>
    );
  }

  return (
    <TaskScreen
      photo={photo}
      title={item.title}
      onClose={onClose}
      closeLabel={closeLabel || 'Tutti gli esercizi'}
      aside={<TriesChip id={item.id} title={item.title} onRestart={retry} />}
      footer={footer}
      strip={kind !== 'strutture'}
      timer={{ ...timer, resetKey: item.id, done: checked }}
    >
      {checked && <ScoreLine score={score} total={total} />}
      {kind === 'ascolto' && !checked && <AudioCard rec={rec} />}
      {kind === 'lettura' && (
        <div className="im-seg2 two" role="tablist" aria-label="Testo o domande">
          <button type="button" role="tab" aria-selected={view === 'testo'} className={view === 'testo' ? 'on' : ''} onClick={() => setView('testo')}>
            Testo
          </button>
          <button type="button" role="tab" aria-selected={view === 'domande'} className={view === 'domande' ? 'on' : ''} onClick={() => setView('domande')}>
            Domande
          </button>
        </div>
      )}
      {kind === 'lettura' && view === 'testo' && (
        <div className="im-lv-text ex-text">
          {(item.text || []).map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </div>
      )}
      {(kind !== 'lettura' || view === 'domande') && (
        <QuestionList questions={item.questions} answers={answers} open={open} checked={checked} onOpen={setOpen} onPick={pick} />
      )}
      {checked && kind === 'ascolto' && item.lines && (
        <button type="button" className="ex-script" onClick={() => setShowScript(true)}>
          Mostra il testo
        </button>
      )}
      {showScript && (
        <Sheet title="Il testo" onClose={() => setShowScript(false)}>
          <div className="im-transcript-text">
            {item.lines.map((line, i) => (
              <p key={i}>
                {line.s !== 'V' && <b>{line.s} </b>}
                {line.it}
              </p>
            ))}
          </div>
        </Sheet>
      )}
    </TaskScreen>
  );
}
