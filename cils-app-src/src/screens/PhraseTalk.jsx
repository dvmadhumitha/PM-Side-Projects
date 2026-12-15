/*
 * Frasi · a group as short conversations or as a monologue
 * (data/phrase-dialogues.json): the group's photo, its moments as segments,
 * then the lines. A conversation alternates: the other person on the left,
 * you on the right in green. A monologue is one question and your answer as
 * one turn, its linking words picked out ([Poi], [Alla fine]). Tap a line to
 * hear it, with your own first name and your own ending (andata or andato);
 * in a monologue the rest of your answer follows, each line lit as it is read.
 */
import { useEffect, useRef, useState } from 'react';
import { speakLine, stopSpeech } from '../app.js';
import talks from '../data/phrase-dialogues.json';
import { En, useEnglish } from '../shell/english.jsx';
import { firstName } from '../shell/greetings.js';
import ToolTop, { Segments } from '../shell/ToolTop.jsx';
import { Marked, forWho } from './Tempi.jsx';

export const talkFor = (id) => talks[id] || null;

const withName = (text) => text.replace(/\{nome\}/g, firstName() || 'Priya');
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
  const [english] = useEnglish();
  // The reading in progress: a new tap, a new moment or leaving ends it.
  const reading = useRef(0);
  const busy = useRef(false);
  const stop = () => {
    reading.current += 1;
    busy.current = false;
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
      await speakLine(forWho(plain(withName(lines[k].it))));
      if (reading.current !== mine) return;
    }
    busy.current = false;
  };
  return (
    <div className={`im-page pt pk${mono ? ' mono' : ''}${english ? ' en' : ''}`}>
      <ToolTop title={title} onBack={onBack} />
      <div className="tc-photo">
        <img src={photo} alt="" />
      </div>
      <Segments items={moments.map((x, k) => ({ id: String(k), label: x.label }))} value={String(m)} onChange={pick} label={title} />
      <ol className="pk-talk" key={m}>
        {moments[m].lines.map((line, i) => (
          <li key={i} className={`pk-line ${line.who === 'tu' ? 'tu' : 'loro'}`}>
            <button type="button" className={`pk-bubble${on === i ? ' on' : ''}`} onClick={() => say(i)}>
              <span lang="it">
                <Marked text={withName(line.it)} />
              </span>
              <En it={plain(withName(line.it))} en={withName(line.en)} />
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
