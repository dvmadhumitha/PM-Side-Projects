/*
 * Frasi · a group as short conversations or as a monologue
 * (data/phrase-dialogues.json): the group's photo, its moments as segments,
 * then the lines. A conversation alternates: the other person on the left,
 * you on the right in green. A monologue is one question and your answer as
 * one turn, its linking words picked out ([Poi], [Alla fine]). Tap a line to
 * hear it, with your own first name and your own ending (andata or andato);
 * in a monologue the rest of your answer follows, each line lit as it is read.
 * Each turn has its speaker's picture, the one the Esaminatore AI chat uses,
 * beside its last line; it moves while that turn is read aloud.
 */
import { useEffect, useRef, useState } from 'react';
import { Xa as Avatar, speakLine, stopSpeech } from '../app.js';
import talks from '../data/phrase-dialogues.json';
import { En, useEnglish } from '../shell/english.jsx';
import { firstName } from '../shell/greetings.js';
import ToolTop, { Segments } from '../shell/ToolTop.jsx';
import { Marked, forWho } from './Tempi.jsx';

export const talkFor = (id) => talks[id] || null;

const withName = (text) => text.replace(/\{nome\}/g, firstName() || 'Priya');
// The Esaminatore AI chat's colours: the other person's default, yours.
const ACCENT = { loro: '#2E6B5E', tu: '#1E6B4F' };
const plain = (text) => text.replace(/[[\]]/g, '');

// Every line of every conversation and monologue as a plain phrase, for Frasi search.
export const talkPhrases = () =>
  Object.values(talks).flatMap((talk) =>
    talk.moments.flatMap((moment) => moment.lines.map((line) => ({ it: plain(withName(line.it)), en: withName(line.en) }))),
  );

export default function PhraseTalk({ id, title, photo, onBack }) {
  const { kind, moments } = talks[id];
  const mono = kind === 'monologo';
  const [m, setM] = useState(0);
  const [on, setOn] = useState(-1);
  const [talking, setTalking] = useState(-1);
  const [english] = useEnglish();
  // The reading in progress: a new tap, a new moment or leaving ends it.
  const reading = useRef(0);
  const busy = useRef(false);
  const stop = () => {
    reading.current += 1;
    busy.current = false;
    setTalking(-1);
    stopSpeech();
  };
  useEffect(() => stop, []);
  const pick = (k) => {
    stop();
    setM(Number(k));
    setOn(-1);
  };
  const say = async (i) => {
    const lines = moments[m].lines;
    if (busy.current && on === i) {
      stop();
      return;
    }
    stop();
    const mine = reading.current;
    busy.current = true;
    // A conversation line is read on its own; a monologue answer carries on.
    const last = mono && lines[i].who === 'tu' ? lines.length - 1 : i;
    for (let k = i; k <= last; k += 1) {
      setOn(k);
      setTalking(k);
      await speakLine(forWho(plain(withName(lines[k].it))));
      if (reading.current !== mine) return;
    }
    busy.current = false;
    setTalking(-1);
  };
  const lines = moments[m].lines;
  // A turn is a run of lines by the same speaker; its picture sits by its last line.
  const turnEnd = (i) => i === lines.length - 1 || lines[i + 1].who !== lines[i].who;
  const turnOf = (i) => {
    let a = i;
    while (a > 0 && lines[a - 1].who === lines[i].who) a -= 1;
    return [a, i];
  };
  return (
    <div className={`im-page pt pk${mono ? ' mono' : ''}${english ? ' en' : ''}`}>
      <ToolTop title={title} onBack={onBack} />
      <div className="tc-photo">
        <img src={photo} alt="" />
      </div>
      <Segments items={moments.map((x, k) => ({ id: String(k), label: x.label }))} value={String(m)} onChange={pick} label={title} />
      <ol className="pk-talk" key={m}>
        {lines.map((line, i) => {
          const who = line.who === 'tu' ? 'tu' : 'loro';
          const [a, b] = turnOf(i);
          const face = turnEnd(i) ? (
            <Avatar accent={ACCENT[who]} size={30} state={talking >= a && talking <= b ? 'speaking' : 'idle'} />
          ) : (
            <span className="pk-face-gap" aria-hidden="true" />
          );
          return (
            <li key={i} className={`pk-line ${who}`}>
              {who === 'loro' && face}
              <button type="button" className={`pk-bubble${on === i ? ' on' : ''}`} onClick={() => say(i)}>
                <span lang="it">
                  <Marked text={withName(line.it)} />
                </span>
                <En it={plain(withName(line.it))} en={withName(line.en)} />
              </button>
              {who === 'tu' && face}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
