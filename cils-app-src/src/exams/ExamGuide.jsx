/*
 * Com'è l'esame: how the chosen exam is marked, on one screen.
 *
 *   once    right after the exam and level are chosen, full screen, ending in Inizia
 *   again   from the row at the top of Prove (#esame-guida), with the tab bar
 *
 * One bar for each thing that must be passed, as long as its points; the pass
 * mark is the gold line, and the bar is tinted up to it. CELI adds its written
 * parts together, so its written bar shows them side by side. Everything comes
 * from `score` in catalog.js.
 */
import { En, EnToggle } from '../shell/english.jsx';
import { IconBack, IconChevron } from '../shell/icons.jsx';

const HERO = `${import.meta.env.BASE_URL}img/scenes/classe.webp`;

// The colours of CELI's written parts (the same as elsewhere in the app).
const PART_COLOR = {
  Lettura: '#2f6690',
  Scrittura: '#1e6b4f',
  Ascolto: '#c9603a',
  'Competenza linguistica': '#8d6a1c',
  'Ascolto e parlato': '#c9603a',
};

const halves = (score) => score.parts.some((p) => p.of);

// "5 prove · 100 punti", or "Scritto e orale · 160 punti" for CELI.
export function guideLine(score) {
  return halves(score)
    ? { it: `Scritto e orale · ${score.total} punti`, en: `Written and oral · ${score.total} points` }
    : { it: `${score.parts.length} prove · ${score.total} punti`, en: `${score.parts.length} papers · ${score.total} points` };
}

// The pass rule in one sentence.
export function guideRule(score) {
  if (halves(score)) {
    const [written, oral] = score.parts;
    return {
      it: `Servono almeno ${written.pass} allo scritto e ${oral.pass} all’orale.`,
      en: `You need at least ${written.pass} in the written exam and ${oral.pass} in the oral.`,
    };
  }
  // CILS and PLIDA mark every paper alike (test/guide.test.mjs checks it).
  const { pass } = score.parts[0];
  return { it: `Servono almeno ${pass} punti in ogni prova.`, en: `You need at least ${pass} points in every paper.` };
}

// The short line on Prove's row: "11 su 20 in ogni prova", "Scritto 72/120 · orale 22/40".
export function guideShort(score) {
  if (halves(score)) {
    const [w, o] = score.parts;
    return { it: `Scritto ${w.pass}/${w.max} · orale ${o.pass}/${o.max}`, en: `Written ${w.pass}/${w.max} · oral ${o.pass}/${o.max}` };
  }
  const { pass, max } = score.parts[0];
  return { it: `${pass} su ${max} in ogni prova`, en: `${pass} of ${max} in every paper` };
}

function Bar({ part, widest }) {
  const style = { '--w': part.max / widest, '--pass': part.pass / part.max };
  let at = 0;
  return (
    <span className={`xg-bar${part.of ? ' parts' : ''}`} style={style} aria-hidden="true">
      {part.of ? (
        part.of.map((p) => {
          const from = at / part.max;
          at += p.max;
          return <s key={p.name} style={{ '--a': from, '--b': at / part.max, '--c': PART_COLOR[p.name] || '#6b7a70' }} />;
        })
      ) : (
        <i />
      )}
      <em />
    </span>
  );
}

function Parts({ score }) {
  const widest = Math.max(...score.parts.map((p) => p.max));
  return (
    <ul className="xg-parts">
      {score.parts.map((part) => (
        <li key={part.name} aria-label={`${part.name}: almeno ${part.pass} su ${part.max}`}>
          <b>
            {part.name}
            <En it={part.name} en={part.en} />
          </b>
          <span className="xg-n">
            <span>{part.pass}</span>/{part.max}
          </span>
          <Bar part={part} widest={widest} />
          {part.of && (
            <span className="xg-legend">
              {part.of.map((p) => (
                <span key={p.name}>
                  <i style={{ '--c': PART_COLOR[p.name] || '#6b7a70' }} />
                  {p.name} {p.max}
                </span>
              ))}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

// `onStart`: the first time, with Inizia and no tab bar. `onBack`: from Prove.
export default function ExamGuide({ score, onStart, onBack }) {
  const line = guideLine(score);
  const rule = guideRule(score);
  return (
    <div className={`xg${onStart ? ' first' : ''}`}>
      <header className="xg-hero">
        <img src={HERO} alt="" />
        <span className="xg-scrim" aria-hidden="true" />
        {onBack && (
          <button type="button" className="im-round" onClick={onBack} aria-label="Torna alle prove">
            <IconBack />
          </button>
        )}
        <EnToggle className="on-photo" />
        <div className="xg-title">
          <h1>{score.title}</h1>
          <p>
            {line.it}
            <En it={line.it} en={line.en} />
          </p>
        </div>
      </header>
      <Parts score={score} />
      <p className="xg-rule">
        {rule.it}
        <En it={rule.it} en={rule.en} />
      </p>
      {onStart && (
        <button type="button" className="im-btn primary xg-go" onClick={onStart}>
          Inizia
        </button>
      )}
    </div>
  );
}

// Prove's first row: the exam in miniature, opening the guide.
export function ExamRow({ score, onClick }) {
  const widest = Math.max(...score.parts.map((p) => p.max));
  const short = guideShort(score);
  return (
    <button type="button" className="pv-exam" onClick={onClick}>
      <span className="pv-mini" aria-hidden="true">
        {score.parts.map((p) => (
          <i key={p.name} style={{ '--w': p.max / widest, '--p': p.pass / p.max }} />
        ))}
      </span>
      <span className="pv-t">
        <b>
          Com’è l’esame
          <En it="Com’è l’esame" en="How the exam is marked" />
        </b>
        <small>{short.it}</small>
      </span>
      <span className="pv-go" aria-hidden="true">
        <IconChevron size={20} />
      </span>
    </button>
  );
}
