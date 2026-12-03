/*
 * The certificate the learner is working towards, on the exam picker: their
 * name, then the exam and the level as they choose them.
 *
 *   step 1   the name writes itself, the seal pops, a shine passes (the first time)
 *   step 2   the exam fills in; choosing a level stamps it in terracotta ink
 *
 * Styles and movement: src/styles/picker.css. With reduced motion it is simply there.
 */

const GOLD = '#c99a2e';
const GREEN = '#1e6b4f';
const DEEP = '#13241b';
const TERRA = '#ee6a3c';
const TERRA_INK = '#a6452a';
const DISPLAY = 'Newsreader, Georgia, serif';
const UI = 'Hanken Grotesk, system-ui, sans-serif';

// The seal's scalloped edge: a star of 18 points.
const SEAL = Array.from({ length: 36 }, (_, i) => {
  const r = i % 2 === 0 ? 23 : 19.5;
  const a = (Math.PI * i) / 18 - Math.PI / 2;
  return `${(280 + r * Math.cos(a)).toFixed(1)},${(164 + r * Math.sin(a)).toFixed(1)}`;
}).join(' ');

// Drops of ink thrown out as the stamp lands.
const INK = Array.from({ length: 7 }, (_, i) => {
  const a = (2 * Math.PI * i) / 7 + 0.4;
  const d = 30 + (i % 3) * 6;
  return { x: Math.round(Math.cos(a) * d), y: Math.round(Math.sin(a) * d), r: 1.5 + (i % 2) * 0.8 };
});

function Stamp({ level }) {
  return (
    <g transform="translate(204 150) rotate(-14) translate(-40 -40)">
      <g className="cert-stamp">
        <g filter="url(#cert-rough)" opacity="0.9">
          <circle cx="40" cy="40" r="33" fill="#fffaf0" fillOpacity="0.35" stroke={TERRA_INK} strokeWidth="3.2" />
          <circle cx="40" cy="40" r="27" fill="none" stroke={TERRA_INK} strokeWidth="1.1" />
          <text x="40" y="29" textAnchor="middle" fontFamily={UI} fontSize="7" fontWeight="700" letterSpacing="1.5" fill={TERRA_INK}>
            LIVELLO
          </text>
          <text x="40" y="54" textAnchor="middle" fontFamily={DISPLAY} fontSize="25" fontWeight="600" fill={TERRA_INK}>
            {level}
          </text>
        </g>
      </g>
      {INK.map((dot, i) => (
        <circle key={i} className="cert-ink" cx="40" cy="40" r={dot.r} fill={TERRA_INK} style={{ '--x': `${dot.x}px`, '--y': `${dot.y}px` }} />
      ))}
    </g>
  );
}

export default function Certificate({ name, exam, level, intro = false, small = false }) {
  // A long first name still fits between the borders.
  const nameSize = name && name.length > 13 ? Math.max(19, Math.round((35 * 13) / name.length)) : 35;
  const spoken = ['Il tuo certificato', name && `a nome di ${name}`, exam, level].filter(Boolean).join(', ');
  return (
    <div className={`cert-hero${small ? ' small' : ''}${intro ? ' intro' : ''}`} role="img" aria-label={spoken}>
      <svg viewBox="0 0 340 210" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <pattern id="cert-guil" width="8" height="8" patternUnits="userSpaceOnUse">
            {[0, 4, 8].map((x) => (
              <path key={x} d={`M${x} 0 L${x + 4} 4 L${x} 8 L${x - 4} 4 Z`} fill="none" stroke="#f1d9a0" strokeWidth="0.8" />
            ))}
          </pattern>
          <linearGradient id="cert-shine" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset=".5" stopColor="#fff" stopOpacity=".55" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <clipPath id="cert-paper">
            <rect width="340" height="210" rx="10" />
          </clipPath>
          <filter id="cert-rough">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" />
            <feDisplacementMap in="SourceGraphic" scale="2.2" />
          </filter>
        </defs>

        {/* the paper and its gold border */}
        <rect width="340" height="210" rx="10" fill="#fffaf0" />
        <rect x="6" y="6" width="328" height="198" rx="7" fill="none" stroke={GOLD} strokeWidth="1.4" />
        <rect x="11.5" y="11.5" width="317" height="187" rx="5" fill="none" stroke="url(#cert-guil)" strokeWidth="7" />
        <rect x="17" y="17" width="306" height="176" rx="4" fill="none" stroke={GOLD} strokeWidth="0.7" />

        <text x="170" y="45" textAnchor="middle" fontFamily={UI} fontSize="8.6" fontWeight="700" letterSpacing="2.2" fill={GREEN}>
          CERTIFICAZIONE DI LINGUA ITALIANA
        </text>
        <text x="170" y="66" textAnchor="middle" fontFamily={DISPLAY} fontStyle="italic" fontSize="11" fill="#6b7a70">
          rilasciata a
        </text>
        <text className="cert-name" x="170" y="104" textAnchor="middle" fontFamily={DISPLAY} fontStyle="italic" fontSize={nameSize} fill={DEEP}>
          {name}
        </text>
        <line x1="88" y1="116" x2="252" y2="116" stroke="#ded3bb" strokeWidth="1" />

        <text x="72" y="144" fontFamily={UI} fontSize="7.5" fontWeight="700" letterSpacing="1.6" fill="#8a948d">
          ESAME
        </text>
        {exam ? (
          <text key={exam} className="cert-exam" x="72" y="166" fontFamily={DISPLAY} fontSize="21" fontWeight="600" fill={GREEN}>
            {exam}
          </text>
        ) : (
          <line x1="72" y1="167" x2="152" y2="167" stroke={GOLD} strokeWidth="1.3" strokeDasharray="2 4" />
        )}
        {/* the level's field; once chosen, the stamp (which says LIVELLO) takes its place */}
        {!level && (
          <>
            <text x="176" y="144" fontFamily={UI} fontSize="7.5" fontWeight="700" letterSpacing="1.6" fill="#8a948d">
              LIVELLO
            </text>
            <line x1="176" y1="167" x2="226" y2="167" stroke={GOLD} strokeWidth="1.3" strokeDasharray="2 4" />
          </>
        )}

        {/* the seal: the logo's A and its three dots */}
        <g className="cert-seal">
          <path d="M270 176 L262 200 L270 195 L276 202 L278 180 Z" fill={TERRA} />
          <path d="M290 176 L298 200 L290 195 L284 202 L282 180 Z" fill={TERRA_INK} />
          <polygon points={SEAL} fill="#f5b82e" stroke={GOLD} strokeWidth="1" />
          <circle cx="280" cy="164" r="15" fill="none" stroke="#fff3cf" strokeWidth="1" />
          <text x="277.5" y="170" textAnchor="middle" fontFamily={DISPLAY} fontWeight="700" fontSize="16" fill={DEEP}>
            A
          </text>
          <circle cx="285.2" cy="168.6" r="1.25" fill={TERRA} />
          <circle cx="288.6" cy="168.6" r="1.25" fill={TERRA} />
          <circle cx="292" cy="168.6" r="1.25" fill={DEEP} />
        </g>

        {/* keyed by the level, so choosing another level stamps again */}
        {level && <Stamp key={level} level={level} />}

        <g clipPath="url(#cert-paper)">
          <rect className="cert-shine" x="-140" y="0" width="90" height="210" fill="url(#cert-shine)" />
        </g>
      </svg>
    </div>
  );
}
