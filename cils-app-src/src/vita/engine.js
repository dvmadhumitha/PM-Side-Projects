/*
 * Vita a Milano: the film you take part in (Orale → Vita a Milano).
 *
 * A drawn scene in Milan, one conversation at a time: the other person speaks
 * with a recorded voice and moves their lips, hands and face; you answer by
 * voice or in writing (Parla tu), or watch the whole scene first (Guarda prima).
 *
 * The film draws itself into a shadow root, so its styles and the app's never
 * meet. The screen around it (top bar, the end of the scene) is
 * screens/Vita.jsx, which loads this file only when a scene starts.
 *
 *   createFilm(host, opts) → { end, destroy, setEnglish }
 *     opts.ep, opts.lvl ('A2' | 'B1'), opts.g ('f' Ana | 'm' Leo), opts.mode ('live' | 'demo')
 *     opts.base      where the app is served (the voices are in audio/vita/)
 *     opts.player    an <audio> already unlocked by the tap that started the scene
 *     opts.listen    { supported(), create({ onUpdate, onEnd }) } speech to text
 *     opts.speak     (text, rate) → Promise: a line with no recording (the phone's voice)
 *     opts.ask       (prompt) → Promise<string>: the AI, only for replies the scene does not expect
 *     opts.skipIntro  start at the first line (Rifai), not with the chapter's opening
 *     opts.onProgress(fraction), opts.onEnd({ reason, mode, ep, lvl, g, npc, log })
 *
 * The lines (A2 and B1) are in content.json; env.json has the loudness of every
 * recording, 25 values a second, so the mouths follow the voice.
 */
import CONTENT from './content.json';
import ENV from './env.json';
import { VITA_BY_ID } from './chapters.js';

export const vocabOf = (ep, lvl) => CONTENT[ep][lvl].vocab;

const CSS = `
:host{display:block;--paper:#f7f4ec;--ink:#1c2b23;--ink2:#3a4942;--muted:#55635a;--green:#1e6b4f;--green-d:#175840;--tint:#eaf2ec;--terra:#c9603a;--terra-ink:#a6452a;--terra-tint:#fbede6;--gold:#c99a2e;--gold-soft:#f1d9a0;--deep:#13241b;--line:#ddd7c7;--ui:'Hanken Grotesk',system-ui,-apple-system,'Segoe UI',sans-serif;--disp:'Newsreader',Georgia,serif}
*{box-sizing:border-box}
button{font-family:inherit;cursor:pointer;color:inherit;-webkit-tap-highlight-color:transparent}
.vf{height:100%;display:flex;flex-direction:column;font-family:var(--ui);color:var(--ink);-webkit-font-smoothing:antialiased}
.scene{position:relative;flex:none;height:clamp(250px,calc(100% - 222px),470px);overflow:hidden;background:var(--deep);transition:height .5s ease}
.vf.demo .scene{height:clamp(250px,calc(100% - 100px),560px)}
.vf.booking .scene{height:clamp(140px,calc(100% - 420px),300px)}
.scene>svg{position:absolute;inset:0;width:100%;height:100%}
#cam{transition:transform .75s cubic-bezier(.3,.7,.2,1)}
#cam.snap{transition:none}
.hand .fx{display:none}
.hand[data-fx=pinch] .pinch,.hand[data-fx=point] .point,.hand[data-fx=open] .open,.hand[data-fx=glass] .glass,.hand[data-fx=pos] .pos,.hand[data-fx=paper] .paper,.hand[data-fx=phone] .phone,.hand[data-fx=card] .card,.hand[data-fx=cash] .cash,.hand[data-fx=cup] .cup,.hand[data-fx=pkg] .pkg,.hand[data-fx=doc] .doc,.hand[data-fx=keys] .keys,.hand[data-fx=stamp] .stamp,.hand[data-fx=steth] .steth,.hand[data-fx=pen] .pen,.hand[data-fx=cheese] .cheese{display:inline}
#taxiC{transition:transform 2.4s cubic-bezier(.2,.7,.2,1)}
#taxiC.away{transform:translateX(300px)}
#pD{transition:opacity .6s ease}
#title{position:absolute;inset:0;z-index:5;background:var(--deep);color:#fbf7ee;display:grid;place-content:center;justify-items:center;gap:4px;text-align:center;padding:20px;opacity:0;pointer-events:none;transition:opacity .5s ease}
#title.on{opacity:1}
#title small{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#f5b82e;font-weight:700}
#title b{font:600 15px var(--ui);color:#cfd8d2;margin-top:10px}
#title h2{font:500 36px/1.05 var(--disp);margin:0;color:#fff}
#title span{font-size:14px;color:#cfd8d2;margin-top:6px}
#fade{position:absolute;inset:0;background:var(--deep);opacity:0;pointer-events:none;transition:opacity .35s ease;z-index:2}
#fade.on{opacity:1}
.hl{fill:none;stroke:#f5b82e;stroke-width:4;opacity:0}
.hl.on{opacity:1;animation:pulse .45s ease-in-out infinite alternate}
@keyframes pulse{from{stroke-width:3;opacity:.5}to{stroke-width:6;opacity:1}}
#steam circle{opacity:0}
#steam.on circle{animation:puff 1.1s ease-out infinite}
#steam.on circle:nth-child(2){animation-delay:.3s}#steam.on circle:nth-child(3){animation-delay:.6s}
@keyframes puff{0%{opacity:0;transform:translateY(6px)}30%{opacity:.9}100%{opacity:0;transform:translateY(-22px)}}
#train{transition:transform 3s cubic-bezier(.2,.7,.2,1)}
#train.away{transform:translateX(520px)}
#scB .legs,.mini .legs,.mini .arm,.mini .hand{display:none}
.charm{transform-box:fill-box;transform-origin:50% 0;animation:swing 2.4s ease-in-out infinite alternate}
@keyframes swing{from{transform:rotate(-7deg)}to{transform:rotate(7deg)}}
.cap{position:absolute;left:10px;right:10px;bottom:10px;z-index:3;text-align:left;border:0;border-radius:16px;padding:9px 14px 10px;background:rgba(251,247,238,.96);color:var(--ink);box-shadow:0 6px 18px rgba(0,0,0,.22);display:grid;gap:2px;font:400 17px/1.3 var(--ui)}
.cap[hidden]{display:none}
.cap b{font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--terra-ink)}
.cap.me b{color:var(--green-d)}
.cap u{text-decoration:none;color:#8f897a;transition:color .12s}
.cap u.lit{color:var(--ink)}
.cap i{display:none;font-style:normal;font-size:14px;color:var(--muted);border-top:1px dashed var(--line);margin-top:4px;padding-top:4px}
.cap.open i,.vf.en .cap i{display:block}
.cap.narr{background:rgba(19,36,27,.92);color:#fbf7ee}.cap.narr b{color:#f5b82e}.cap.narr u.lit{color:#fbf7ee}.cap.narr i{color:#cfd8d2;border-top-color:rgba(255,255,255,.25)}
.cap.heard u{color:var(--ink)}
.panel{flex:1;min-height:0;display:flex;flex-direction:column;gap:10px;padding:14px 18px 0}
.vf.booking .panel{padding-top:10px}
/* the scene's controls */
.chips{display:grid;gap:10px}
.chip{min-height:46px;padding:10px 16px;border-radius:16px;border:1.5px solid #cfe0d6;background:#fff;font:600 15.5px/1.25 var(--ui);color:var(--green-d);text-align:left}
.chip:disabled{opacity:.45;cursor:default}
.ctl{display:flex;align-items:center;justify-content:center;gap:34px;margin-top:4px}
.sm{width:48px;height:48px;flex:none;border-radius:50%;border:1.5px solid #ddd6c6;background:#fff;color:var(--ink2);display:grid;place-items:center}
.sm.on{border-color:var(--green);color:var(--green-d);background:var(--tint)}
.mic{width:68px;height:68px;flex:none;border-radius:50%;border:0;background:var(--green);color:#fff;display:grid;place-items:center;box-shadow:0 8px 20px rgba(30,107,79,.32)}
.mic.rec{background:var(--terra-ink);box-shadow:0 0 0 0 rgba(166,69,42,.35);animation:rec 1.2s ease-out infinite}
@keyframes rec{to{box-shadow:0 0 0 16px rgba(166,69,42,0)}}
.sm:disabled,.mic:disabled{opacity:.4;cursor:default;animation:none}
.heard{min-height:102px;padding:12px 16px;border-radius:16px;border:1.5px dashed #cfe0d6;background:#fff;font:500 17px/1.35 var(--ui);color:var(--ink)}
.heard:empty::before{content:'…';color:var(--muted)}
.type{display:flex;gap:10px;align-items:center;min-height:102px}
.type input{flex:1;min-width:0;height:54px;border-radius:27px;border:1.5px solid #c9c2b0;padding:0 18px;font:500 16px var(--ui);background:#fff;color:var(--ink)}
.type input:focus{outline:2px solid var(--green);outline-offset:1px}
.send{width:54px;height:54px;flex:none;border-radius:50%;border:0;background:var(--green);color:#fff;display:grid;place-items:center}
.send:disabled{opacity:.4}
.duo{display:flex;gap:12px}
.btn{flex:1;min-height:54px;border-radius:28px;border:1.5px solid transparent;padding:0 20px;font:700 16px var(--ui);display:flex;align-items:center;justify-content:center;gap:8px}
.btn.primary{background:var(--green);color:#fff}
.btn.second{background:#fff;color:var(--ink);border-color:#e4e0d4}
.btn:disabled{opacity:.45;cursor:default}
button:focus-visible,input:focus-visible{outline:3px solid var(--gold);outline-offset:2px}
/* the taxi app, while you book */
.phone{border:2px solid var(--deep);border-radius:22px;overflow:hidden;background:#fff;box-shadow:0 8px 22px rgba(19,36,27,.18);animation:in .35s ease}
@keyframes in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.pbar{display:flex;justify-content:space-between;padding:6px 14px;background:var(--deep);color:#fff;font-size:12px;font-weight:700}
.pmap{display:block;width:100%;height:70px}
.pbody{padding:10px 12px 12px;display:grid;gap:8px}
.pbody .btn{min-height:50px}
.field{display:flex;align-items:center;gap:12px;padding:8px 14px;border:1.5px solid var(--line);border-radius:14px;font-size:16px}
.field i{width:12px;height:12px;border-radius:50%;background:var(--green);flex-shrink:0}
.field small{display:block;font-size:12px;color:var(--muted)}
.field.to{cursor:text}
.field.to i{border-radius:3px;background:var(--terra)}
.field input{border:0;outline:0;font:inherit;font-size:16px;width:100%;background:none;color:var(--ink);padding:0}
.sug{display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:44px;padding:8px 14px;border:1.5px solid var(--green);border-radius:12px;background:var(--tint);font:inherit;color:var(--ink);text-align:left;animation:in .25s ease}
.sug[hidden]{display:none}.sug span{font-size:13px;color:var(--muted)}
.driver{display:flex;gap:14px;align-items:center}
.driver b{font-size:17px}.driver span{display:block;font-size:14px;color:var(--muted)}
.driver .face{width:52px;height:52px;border-radius:50%;overflow:hidden;flex-shrink:0}
.plate{display:inline-block!important;margin-top:4px;padding:2px 8px;border-radius:6px;background:var(--gold-soft);color:#4a3a10!important;font-weight:700;font-size:13px!important}
.over{font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--terra-ink)}
.spin{width:22px;height:22px;border-radius:50%;border:3px solid var(--tint);border-top-color:var(--green);animation:sp 1s linear infinite}
@keyframes sp{to{transform:rotate(360deg)}}
.dash{stroke-dasharray:400;stroke-dashoffset:400;transition:stroke-dashoffset 1.4s ease}
.dash.on{stroke-dashoffset:0}
.ent{font-weight:500;color:var(--muted)}
.vf:not(.en) .ent{display:none!important}
.vf.en .ent{display:inline!important}
small .ent::before,span .ent::before{content:' · '}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
`;

const MARKUP = `<div class="vf">
  <div class="scene" id="scene">
    <svg viewBox="0 0 400 340" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g id="cam"><g class="sc" id="scA"></g><g class="sc" id="scB" display="none"></g><g class="sc" id="scC" display="none"></g><g class="sc" id="scBar" display="none"></g><g class="sc" id="scM1" display="none"></g><g class="sc" id="scM2" display="none"></g><g class="sc" id="scDeli" display="none"></g><g class="sc" id="scCom" display="none"></g><g class="sc" id="scMed" display="none"></g><g class="sc" id="scCasa" display="none"></g></g>
      <g display="none"><g id="pD"></g><g id="pP"></g></g>
    </svg>
    <div id="fade"></div>
    <div id="title"></div>
    <button class="cap" id="cap" type="button" hidden aria-label="Mostra la traduzione"></button>
  </div>
  <div class="panel" id="panel" aria-live="polite"></div>
</div>`;

const ICONS = {
  mic: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',
  stop: '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.5" y="6.5" width="11" height="11" rx="2.5"/></svg>',
  keys: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6.5 10h.01M10 10h.01M13.5 10h.01M17 10h.01M7.5 14h9"/></svg>',
  again: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 3.5v5h5"/></svg>',
  send: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13M12 6l6 6-6 6"/></svg>',
  pause: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
  play: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>',
};

export function createFilm(host, opts) {
  const root = host.shadowRoot || host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>${CSS}</style>${MARKUP}`;
  const $ = (s) => root.querySelector(s);
  const $$ = (s) => [...root.querySelectorAll(s)];
  const C = CONTENT;
  const S = { g: opts.g, lvl: opts.lvl, mode: opts.mode, ep: opts.ep, stage: 0, log: [], reasked: {}, unclear: 0, run: 0, busy: false, paused: false, scene: '', intro: false, replied: {}, alive: true, raf: 0, en: Boolean(opts.en), lastNpc: '' };
  const ME = { f: 'Ana', m: 'Leo' };
  const drvG = () => (S.g === 'f' ? 'm' : 'f'); // the other character speaks with the other voice
  const E = () => EPS[S.ep], L = () => C[S.ep][S.lvl], NPC = () => E().npc[drvG()];
  const ARR = 9, PAY = 10; // taxi: index of the arrival line and of the payment line
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const timers = new Set();
  // every pending timer belongs to this film, so closing it stops them all
  const setTimeout = (fn, ms) => { const t = window.setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const enT = (en, tag = 'span') => `<${tag} class="ent">${esc(en)}</${tag}>`;
  const booking = (on) => $('.vf').classList.toggle('booking', on);

  /* ---------- audio: the recordings are files, one per line and voice ---------- */
  const player = opts.player || new Audio();
  const clipUrl = (g, id) => `${opts.base}audio/vita/${S.ep}/${S.lvl}/${g}/${id}.mp3`;
  function playClip(g, id, rate, text) {
    return new Promise((res) => {
      let done = false;
      const fin = () => { if (!done) { done = true; clearTimeout(t); res(); } };
      const t = setTimeout(fin, 2500 + text.length * 110); // never hang if audio cannot play
      player.onended = fin;
      player.onerror = () => setTimeout(fin, 600 + text.length * 45);
      player.src = clipUrl(g, id);
      player.playbackRate = rate || 1;
      player.play().catch(() => setTimeout(fin, 600 + text.length * 45));
    });
  }
  async function speakFree(text) { // a line with no recording: the phone's own voice
    try { await Promise.race([opts.speak(text, S.lvl === 'A2' ? 0.9 : 1), wait(1500 + text.length * 90)]); return; } catch { /* no voice: just wait */ }
    await wait(700 + text.length * 45);
  }
  function prefetch() { // warm the cache with this scene's voices, so each line starts at once
    if (!window.fetch) return;
    const L0 = L(), ids = [...L0.main.map((x) => x.id), ...Object.keys(L0.react)];
    const urls = [...ids.map((id) => clipUrl(drvG(), id)), ...Object.keys(L0.pdemo).map((id) => clipUrl(S.g, 'p_' + id))];
    let i = 0;
    const next = () => { if (!S.alive || i >= urls.length) return; fetch(urls[i++]).catch(() => {}).finally(next); };
    next(); next();
  }

  /* ---------- characters ---------- */
  /* ---------- characters ---------- */
  const LOOKS = {
    gianni: { skin: '#dba57c', shade: '#c48c62', hair: '#56524d', top: '#22344f', sleeve: '#bdd4e9', pants: '#b9a27c', shoe: '#5a3a22', ht: 'swept', grey: 1, shades: 1, stubble: 1, cloth: 'gilet', bw: 2.6 },
    paola: { skin: '#dfab85', shade: '#c9916a', hair: '#3a2217', top: '#c79b5f', sleeve: '#c79b5f', pants: '#2a2f3a', shoe: '#7a2f18', hb: 'long', ht: 'side', shades: 1, hoops: 1, cloth: 'blazer', lips: '#b3282d' },
    ana: { skin: '#b67c54', shade: '#9c6643', hair: '#1b1310', top: '#5c80a8', sleeve: '#5c80a8', pants: '#23282c', shoe: '#f1ede2', hb: 'bun', ht: 'cap', studs: 1, cloth: 'jacket' },
    leo: { skin: '#b67c54', shade: '#9c6643', hair: '#1b1310', top: '#4e7a5b', sleeve: '#4e7a5b', pants: '#3f536b', shoe: '#f1ede2', ht: 'curls', cloth: 'hoodie' },
    enzo: { skin: '#d9a47c', shade: '#c08a62', hair: '#211a16', top: '#f4efe4', sleeve: '#f4efe4', pants: '#23282c', shoe: '#23282c', ht: 'swept', tache: 1, cloth: 'apron', apron: '#23282c', bw: 2.4 },
    marta: { skin: '#e2b08c', shade: '#cb9670', hair: '#7a3b1e', top: '#23282c', sleeve: '#23282c', pants: '#23282c', shoe: '#23282c', hb: 'bun', ht: 'cap', studs: 1, cloth: 'apron', apron: '#c9603a', lips: '#b3282d' },
    luca: { skin: '#d9a47c', shade: '#c08a62', hair: '#5b3a22', top: '#22344f', sleeve: '#22344f', pants: '#22344f', shoe: '#23282c', ht: 'curls', stubble: 1, glasses: 1, cloth: 'uniform' },
    chiara: { skin: '#e2b08c', shade: '#cb9670', hair: '#171210', top: '#22344f', sleeve: '#22344f', pants: '#22344f', shoe: '#23282c', hb: 'bob', ht: 'side', studs: 1, cloth: 'uniform', lips: '#b3282d' },
    // Vita a Milano, the first month: the deli counter, the registry office, the doctor, the estate agent
    franco: { skin: '#d9a47c', shade: '#c08a62', hair: '#7d766c', top: '#f4f1ea', sleeve: '#f4f1ea', pants: '#23282c', shoe: '#23282c', ht: 'swept', tache: 1, cloth: 'coat', hat: 'deli', bw: 2.4 },
    rosa: { skin: '#e2b08c', shade: '#cb9670', hair: '#3a2217', top: '#f4f1ea', sleeve: '#f4f1ea', pants: '#23282c', shoe: '#23282c', hb: 'bun', ht: 'side', studs: 1, cloth: 'coat', hat: 'deli', lips: '#b3282d' },
    roberto: { skin: '#dba57c', shade: '#c48c62', hair: '#2b2420', top: '#6b7f5e', sleeve: '#6b7f5e', pants: '#3f4650', shoe: '#2b2420', ht: 'side', glasses: 1, cloth: 'cardigan', tie: '#7a2f18', bw: 2.4 },
    lucia: { skin: '#c98e64', shade: '#b07650', hair: '#5b3a22', top: '#8a5a7a', sleeve: '#8a5a7a', pants: '#2a2f3a', shoe: '#2a2f3a', hb: 'long', ht: 'side', glasses: 1, cloth: 'cardigan', lips: '#a8323a' },
    bassi: { skin: '#e2b08c', shade: '#cb9670', hair: '#b9b4a8', top: '#f4f1ea', sleeve: '#f4f1ea', pants: '#3f4650', shoe: '#2b2420', ht: 'swept', grey: 1, glasses: 1, cloth: 'coat', steth: 1, shirt: '#bcd0e6', bw: 2.4 },
    conti: { skin: '#d9a47c', shade: '#c08a62', hair: '#171210', top: '#f4f1ea', sleeve: '#f4f1ea', pants: '#2a2f3a', shoe: '#2a2f3a', hb: 'bob', ht: 'side', studs: 1, cloth: 'coat', steth: 1, shirt: '#e8c9d0', lips: '#b3282d' },
    matteo: { skin: '#dba57c', shade: '#c48c62', hair: '#3a2217', top: '#2b3a55', sleeve: '#2b3a55', pants: '#2b3a55', shoe: '#5a3a22', ht: 'swept', stubble: 1, cloth: 'suit', lapel: '#22304a', bw: 2.4 },
    silvia: { skin: '#e2b08c', shade: '#cb9670', hair: '#9a5a2c', top: '#3d5a4f', sleeve: '#3d5a4f', pants: '#2a2f3a', shoe: '#7a2f18', hb: 'long', ht: 'side', hoops: 1, cloth: 'suit', lapel: '#324b41', lips: '#b3282d' },
  };
  const lookOf = (who) => (who === 'D' ? NPC().look : S.g === 'f' ? 'ana' : 'leo');
  function hand(skin, dir) {
    return `<circle r="7" fill="${skin}"/><path class="fx pinch" d="M-4.5 -3Q0 -17 4.5 -3Z" fill="${skin}"/><path class="fx point" d="M${4 * dir} -2L${17 * dir} -7" stroke="${skin}" stroke-width="5" stroke-linecap="round"/><path class="fx glass" d="M-5.5 -19H5.5L3.5 -5H-3.5Z" fill="#f08a3c"/><g class="fx pos"><rect x="-8" y="-21" width="16" height="25" rx="3" fill="#22272b"/><rect x="-5.5" y="-18" width="11" height="8" rx="1" fill="#9fd3b6"/></g><rect class="fx paper" x="-5" y="-23" width="10" height="21" fill="#fff" stroke="#b9b4a4" stroke-width=".6"/><g class="fx phone"><rect x="-6" y="-19" width="12" height="22" rx="2.5" fill="#13241b"/><rect x="-4.5" y="-16.5" width="9" height="16" rx="1" fill="#bfe0ea"/></g><rect class="fx card" x="-4" y="-10" width="15" height="10" rx="1.5" fill="#c9603a"/><rect class="fx cash" x="-4" y="-9" width="17" height="8" fill="#7fb38a" stroke="#4e7a5b" stroke-width=".6"/><g class="fx cup"><path d="M-7 -15H7L5 -4H-5Z" fill="#fff" stroke="#b9b4a4"/><path d="M7 -13q6 1 -1 6" stroke="#b9b4a4" fill="none"/></g><path class="fx open" d="M-5 -4V-11M-1.7 -5V-13M1.7 -5V-12.5M5 -4V-10M${6 * dir} 1L${11 * dir} -3" stroke="${skin}" stroke-width="3" stroke-linecap="round"/><g class="fx pkg"><rect x="-11" y="-14" width="22" height="12" rx="3" fill="#fbf7ee" stroke="#c9c2b0"/><path d="M-11 -8H11" stroke="#c9603a" stroke-width="1.6"/></g><g class="fx doc"><rect x="-6" y="-20" width="13" height="18" rx="1.5" fill="#6b1f2a"/><circle cx="0.5" cy="-11" r="2.6" fill="none" stroke="#c99a2e" stroke-width="1"/></g><g class="fx keys"><circle cx="0" cy="-9" r="3.2" fill="none" stroke="#c99a2e" stroke-width="1.6"/><path d="M0 -6V4M0 1H3M0 -2H2.5" stroke="#9aa3ab" stroke-width="1.6"/></g><g class="fx stamp"><rect x="-3" y="-22" width="6" height="11" rx="2" fill="#7a2f18"/><rect x="-6.5" y="-12" width="13" height="5" rx="1" fill="#2b2f33"/></g><g class="fx steth"><circle cx="0" cy="-10" r="5" fill="#b8c0c7" stroke="#3a3f44" stroke-width="1.4"/><path d="M0 -15Q-6 -26 -2 -34" fill="none" stroke="#3a3f44" stroke-width="2"/></g><path class="fx pen" d="M-1 -2L6 -20" stroke="#1d3557" stroke-width="2.6" stroke-linecap="round"/><path class="fx cheese" d="M-10 -4L10 -4L6 -16Z" fill="#f1d38a" stroke="#c99a2e" stroke-width="1.2"/>`;
  }
  function bust(k) {
    const o = LOOKS[k], lips = o.lips || '#8a4a36';
    const shades = (y) => `<g fill="#15181b"><rect x="-17" y="${y}" width="14" height="8" rx="3.5"/><rect x="3" y="${y}" width="14" height="8" rx="3.5"/><rect x="-4" y="${y + 2.5}" width="8" height="2"/></g>`;
    const hairBack = { long: `<path d="M-25 -40Q-27 -66 0 -64Q27 -66 25 -40Q29 -18 22 -2Q15 3 13 -8V-36H-13V-8Q-15 3 -22 -2Q-29 -18 -25 -40Z" fill="${o.hair}"/>`, bob: `<path d="M-24 -40Q-26 -65 0 -63Q26 -65 24 -40Q26 -24 21 -14Q14 -12 13 -20V-36H-13V-20Q-14 -12 -21 -14Q-26 -24 -24 -40Z" fill="${o.hair}"/>`, bun: `<circle cx="0" cy="-63" r="9" fill="${o.hair}"/>` }[o.hb] || '';
    const hairTop = {
      swept: `<path d="M-20 -38Q-23 -62 0 -61Q23 -62 20 -38Q17 -51 0 -52Q-17 -51 -20 -38Z" fill="${o.hair}"/>${o.grey ? '<path d="M-20 -38Q-22 -47 -17 -52L-16.5 -42ZM20 -38Q22 -47 17 -52L16.5 -42Z" fill="#a39e96"/>' : ''}`,
      side: `<path d="M-20 -36Q-24 -62 2 -61Q24 -60 20 -36Q16 -50 4 -52Q-10 -50 -20 -36Z" fill="${o.hair}"/>`,
      cap: `<path d="M-20 -37Q-23 -60 0 -59Q23 -60 20 -37Q15 -50 0 -51Q-15 -50 -20 -37Z" fill="${o.hair}"/>`,
      curls: `<g fill="${o.hair}"><path d="M-20 -38Q-22 -56 0 -56Q22 -56 20 -38Q14 -49 0 -49Q-14 -49 -20 -38Z"/><circle cx="-15" cy="-53" r="6"/><circle cx="-6" cy="-58" r="6.5"/><circle cx="5" cy="-58.5" r="6.5"/><circle cx="14" cy="-54" r="6"/></g>`,
    }[o.ht] + (o.shades ? shades(o.ht === 'side' ? -65 : -63) : '');
    const jewels = (o.hoops ? '<circle cx="-19.5" cy="-25" r="4.5" fill="none" stroke="#c99a2e" stroke-width="1.8"/><circle cx="19.5" cy="-25" r="4.5" fill="none" stroke="#c99a2e" stroke-width="1.8"/>' : '') + (o.studs ? '<circle cx="-19" cy="-29" r="1.8" fill="#f5b82e"/><circle cx="19" cy="-29" r="1.8" fill="#f5b82e"/>' : '');
    const faceHair = (o.stubble ? `<path d="M-17.5 -30Q-15 -13 0 -13Q15 -13 17.5 -30Q11 -21.5 0 -21.5Q-11 -21.5 -17.5 -30Z" fill="${o.hair}" opacity=".3"/>` : '') + (o.tache ? `<path d="M-8 -24.5Q-4 -28 0 -26Q4 -28 8 -24.5Q4 -24 0 -24.6Q-4 -24 -8 -24.5Z" fill="${o.hair}"/>` : '');
    const glasses = o.glasses ? '<g fill="none" stroke="#15181b" stroke-width="1.5"><circle cx="-7.5" cy="-37" r="5.2"/><circle cx="7.5" cy="-37" r="5.2"/><path d="M-2.3 -37H2.3"/></g>' : '';
    const cloth = {
      gilet: `<path d="M-10 0L0 24L10 0Z" fill="#bdd4e9"/><path d="M-10 0L-3 9M10 0L3 9" stroke="#8fb0cf" stroke-width="2" fill="none"/><path d="M-36 34H-6M6 34H36M-36 52H-3M3 52H36M-36 70H-1M1 70H36" stroke="#fff" stroke-width="1" opacity=".18"/><path d="M0 24V86" stroke="#131d2e" stroke-width="1.5"/>`,
      blazer: `<path d="M-9 0L0 26L9 0Z" fill="#fbf7ee"/><path d="M-12 1L0 30L-3 8ZM12 1L0 30L3 8Z" fill="#a87f48"/><path d="M-11 -2Q0 9 11 -2L9 7Q0 14 -9 7Z" fill="#c9603a"/><path d="M4 8L11 24L3 20Z" fill="#c9603a"/>`,
      jacket: `<path d="M-9 0L0 14L9 0Z" fill="#f5b82e"/><path d="M-26 6V86M26 6V86" stroke="#2c3a33" stroke-width="6"/>`,
      hoodie: `<path d="M-9 0L0 12L9 0Z" fill="#f1ede2"/><path d="M-4 12V34M4 12V34" stroke="#f1ede2" stroke-width="1.6"/><path d="M-26 6V86M26 6V86" stroke="#2c3a33" stroke-width="6"/>`,
      apron: `<path d="M-8 0L0 12L8 0Z" fill="${o.skin}"/><path d="M-14 3L-17 24M14 3L17 24" stroke="${o.apron}" stroke-width="3"/><path d="M-19 22H19L24 86H-24Z" fill="${o.apron}"/><rect x="-9" y="38" width="18" height="12" rx="2" fill="#ffffff" opacity=".16"/>`,
      uniform: `<path d="M-9 0L0 16L9 0Z" fill="#f4efe4"/><rect x="-36" y="46" width="72" height="9" fill="#e9d94a"/><path d="M-5 16L0 36L5 16" stroke="#c9603a" stroke-width="2" fill="none"/><rect x="-6" y="34" width="12" height="15" rx="2" fill="#fbf7ee" stroke="#b9b4a4"/>`,
      coat: `<path d="M-9 0L0 14L9 0Z" fill="${o.shirt || '#c9d6e3'}"/><path d="M-13 1L0 34L-4 9ZM13 1L0 34L4 9Z" fill="#e6e1d6"/><path d="M0 34V86" stroke="#d8d2c6" stroke-width="1.5"/><rect x="14" y="40" width="12" height="10" rx="1.5" fill="#ebe6db" stroke="#d3cdc0" stroke-width=".8"/><path d="M17.5 40V34.5" stroke="#1d3557" stroke-width="1.6"/>${o.steth ? '<path d="M-12 2Q-21 30 -6 41Q4 45 6 37M12 2Q17 24 10 33" fill="none" stroke="#3a3f44" stroke-width="2.2"/><circle cx="6" cy="37" r="3.4" fill="#b8c0c7" stroke="#3a3f44" stroke-width="1.2"/>' : ''}`,
      cardigan: `<path d="M-10 0L0 22L10 0Z" fill="#f4efe4"/>${o.tie ? `<path d="M0 6L-3.4 11L0 30L3.4 11Z" fill="${o.tie}"/>` : ''}<path d="M0 22V86" stroke="#00000026" stroke-width="1.4"/><circle cx="3.5" cy="36" r="1.5" fill="#00000038"/><circle cx="3.5" cy="50" r="1.5" fill="#00000038"/><circle cx="3.5" cy="64" r="1.5" fill="#00000038"/>`,
      suit: `<path d="M-10 0L0 20L10 0Z" fill="#f4f6f8"/><path d="M-13 1L0 36L-4 10ZM13 1L0 36L4 10Z" fill="${o.lapel}"/><path d="M0 36V86" stroke="#00000033" stroke-width="1.4"/><circle cx="2.5" cy="52" r="1.6" fill="#00000044"/><rect x="-27" y="44" width="11" height="3" rx="1" fill="${o.lapel}"/>`,
    }[o.cloth];
    const hat = o.hat === 'deli' ? '<path d="M-19 -50Q0 -67 19 -50L17 -44H-17Z" fill="#f7f5f0" stroke="#d9d3c6" stroke-width="1"/>' : '';
    return `<g class="legs"><path d="M-23 78H23V150H5L0 100L-5 150H-23Z" fill="${o.pants}"/><ellipse cx="-14" cy="152" rx="12" ry="5" fill="${o.shoe}"/><ellipse cx="14" cy="152" rx="12" ry="5" fill="${o.shoe}"/></g>
    <g class="torso"><path d="M-36 86V22Q-36 6 -16 3L-8 0H8L16 3Q36 6 36 22V86Z" fill="${o.top}"/>${cloth}</g><g class="prop"></g>
    <g class="head">${hairBack}<rect x="-7" y="-16" width="14" height="20" rx="5" fill="${o.shade}"/><circle class="earL" cx="-19" cy="-34" r="4" fill="${o.shade}"/><circle class="earR" cx="19" cy="-34" r="4" fill="${o.shade}"/><ellipse cx="0" cy="-36" rx="19" ry="22.5" fill="${o.skin}"/>${jewels}${hairTop}${hat}
    <g class="face">${faceHair}<circle class="blush" cx="-11.5" cy="-28" r="4.2" fill="#e2685a" opacity="0"/><circle class="blush" cx="11.5" cy="-28" r="4.2" fill="#e2685a" opacity="0"/>
    <g class="brows" stroke="${o.hair}" stroke-width="${o.bw || 2}" fill="none" stroke-linecap="round"><path class="bL" d="M-12.5 -43.5Q-8 -46.5 -3.5 -44"/><path class="bR" d="M12.5 -43.5Q8 -46.5 3.5 -44"/></g>
    <ellipse class="eye" cx="-7.5" cy="-37" rx="2.1" ry="2.6" fill="#1b1512"/><ellipse class="eye" cx="7.5" cy="-37" rx="2.1" ry="2.6" fill="#1b1512"/>${glasses}
    <path class="nose" d="M0.5 -35Q-3 -28 0.5 -27" stroke="${o.shade}" stroke-width="1.7" fill="none" stroke-linecap="round"/>
    <ellipse class="mouth" cx="0" cy="-20.5" rx="5" ry="1.2" fill="#5a1d14" stroke="${lips}" stroke-width="${o.lips ? 1.6 : 0.9}"/><rect class="teeth" fill="#fff" rx="0.8" height="0"/>
    <path class="smile" fill="none" stroke="${lips}" stroke-width="${o.lips ? 2.2 : 1.8}" stroke-linecap="round"/></g></g>
    <path class="arm aL" fill="none" stroke="${o.sleeve}" stroke-width="13" stroke-linecap="round"/><path class="arm aR" fill="none" stroke="${o.sleeve}" stroke-width="13" stroke-linecap="round"/>
    <g class="hand hL">${hand(o.skin, -1)}</g><g class="hand hR">${hand(o.skin, 1)}</g>`;
  }
  const portrait = (k) => `<svg class="mini" viewBox="-30 -68 60 60" width="100%" height="100%" aria-hidden="true"><rect x="-30" y="-68" width="60" height="60" fill="${k === 'ana' || k === 'leo' ? '#fbede6' : '#eaf2ec'}"/>${bust(k)}<path d="M-5 -21.5Q0 -18 5 -21.5" fill="none" stroke="#8a4a36" stroke-width="1.8" stroke-linecap="round"/></svg>`;
  const ICON = { car: '<path d="M5 16l2-6h10l2 6M4 16h16v4H4zM7 20v2M17 20v2"/>', cup: '<path d="M5 8h11v6a5 5 0 01-5 5H10a5 5 0 01-5-5zM16 10h2a2 2 0 010 5h-2M8 3v2M12 3v2"/>', metro: '<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M9 21l1-4M15 21l-1-4M9 14h.01M15 14h.01"/>', lock: '<rect x="6" y="11" width="12" height="9" rx="2"/><path d="M9 11V8a3 3 0 016 0v3"/>', play: '<path d="M8 5l11 7-11 7z" fill="currentColor"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>', send: '<path d="M5 12h13M12 6l6 6-6 6"/>', pause: '<path d="M8 5v14M16 5v14"/>' };
  const ico = (n, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;

  /* ---------- the three sets ---------- */
  function facade(x, w, base, h, col, shop) {
    const top = base - h, gf = 46;
    let s = `<rect x="${x}" y="${top}" width="${w}" height="${h}" fill="${col}"/><rect x="${x - 2}" y="${top - 4}" width="${w + 4}" height="6" fill="#00000026"/>`;
    for (let y = top + 14; y + 26 < base - gf; y += 40) for (let wx = x + 16; wx + 14 < x + w - 8; wx += 34)
      s += `<rect x="${wx}" y="${y}" width="14" height="24" fill="#5f7d80"/><rect x="${wx - 6}" y="${y}" width="6" height="24" fill="#2f6b55"/><rect x="${wx + 14}" y="${y}" width="6" height="24" fill="#2f6b55"/><rect x="${wx - 7}" y="${y + 24}" width="28" height="2.5" fill="#00000033"/>`;
    if (shop) s += `<rect x="${x + 8}" y="${base - gf + 18}" width="${w - 16}" height="${gf - 18}" fill="#2b3a3a"/><rect x="${x + 10}" y="${base - gf - 9}" width="${w - 20}" height="13" rx="2" fill="#f7f4ec"/><text x="${x + w / 2}" y="${base - gf + 1}" text-anchor="middle" font-size="9" font-weight="800" font-family="Hanken Grotesk,sans-serif" fill="#13241b" letter-spacing="1">${shop[0]}</text><path d="M${x + 4} ${base - gf + 6}H${x + w - 4}L${x + w + 2} ${base - gf + 20}H${x - 2}Z" fill="${shop[1]}"/>`;
    else s += `<rect x="${x + w / 2 - 9}" y="${base - 34}" width="18" height="34" rx="9" fill="#5a3d2a"/>`;
    return s;
  }
  const TAXI = `<rect x="52" y="-12" width="34" height="11" rx="3" fill="#c99a2e"/><text x="69" y="-3.5" text-anchor="middle" font-size="8" font-weight="700" font-family="Hanken Grotesk,sans-serif" fill="#13241b">TAXI</text><path d="M6 44Q8 22 34 20L52 2Q56 -2 64 -2H98Q106 -2 112 4L126 20Q146 22 150 34V48Q150 54 144 54H12Q6 54 6 48Z" fill="#fff" stroke="#13241b" stroke-width="2.5" stroke-linejoin="round"/><path d="M57 4L42 20H78V4ZM84 4V20H118L107 6Q105 4 101 4Z" fill="#bfe0ea" stroke="#13241b" stroke-width="2"/><rect x="6" y="36" width="144" height="5" fill="#c99a2e"/><circle cx="40" cy="54" r="12" fill="#13241b"/><circle cx="40" cy="54" r="5" fill="#ddd"/><circle cx="118" cy="54" r="12" fill="#13241b"/><circle cx="118" cy="54" r="5" fill="#ddd"/>`;
  const CASE = `<rect x="0" y="0" width="26" height="38" rx="4" fill="#c9603a"/><path d="M7 0V-9H19V0" stroke="#13241b" stroke-width="2.5" fill="none"/><path d="M0 12H26M0 26H26" stroke="#a6452a" stroke-width="2"/><circle cx="5" cy="40" r="3" fill="#13241b"/><circle cx="21" cy="40" r="3" fill="#13241b"/>`;
  const SKY = `<rect y="0" width="400" height="58" fill="#f9e9c9"/><rect y="57" width="400" height="58" fill="#f8e3be"/><rect y="114" width="400" height="58" fill="#f6ddb3"/><rect y="171" width="400" height="58" fill="#f4d6a9"/><rect y="228" width="400" height="58" fill="#f3d0a4"/><rect y="285" width="400" height="58" fill="#f1cf9f"/><circle cx="330" cy="46" r="24" fill="#f7c873"/>`;
  function buildSets() {
    $('#scA').innerHTML = `${SKY}${facade(0, 120, 252, 196, '#e7c06a', ['BAR', '#c9603a'])}${facade(120, 100, 252, 214, '#e9b9a4')}${facade(220, 110, 252, 184, '#f1e3c2', ['TABACCHI', '#1e6b4f'])}${facade(330, 90, 252, 204, '#dba06f')}
      <path d="M0 26H400M0 34H400" stroke="#13241b" stroke-width="1" opacity=".35"/>
      <rect x="128" y="196" width="34" height="13" rx="2" fill="#fbf7ee" stroke="#8a8474"/><text x="145" y="205" text-anchor="middle" font-size="5.6" font-weight="700" font-family="Hanken Grotesk,sans-serif" fill="#13241b">VIA PADOVA</text>
      <rect y="252" width="400" height="54" fill="#d8d1c1"/><rect y="304" width="400" height="4" fill="#b7af9c"/><rect y="308" width="400" height="32" fill="#3a4942"/>
      <g transform="translate(200 228) scale(1.25)">${TAXI}</g><g transform="translate(6 262)">${CASE}</g>
      <g class="slot" data-who="P" transform="translate(80 150)"></g><g class="slot" data-who="D" transform="translate(160 150)"></g>`;
    let strip = '', shops = '';
    const cols = ['#e7c06a', '#e9b9a4', '#f1e3c2', '#dba06f'], names = [['MODA', '#c9603a'], ['SCARPE', '#1e6b4f'], ['SALDI', '#c9363a'], ['CAFFÈ', '#c99a2e']];
    for (let k = 0; k < 2; k++) for (let i = 0; i < 4; i++) { strip += facade(k * 400 + i * 100, 100, 150, [96, 82, 104, 88][i], cols[i]); shops += facade(k * 400 + i * 100, 100, 150, [100, 92, 104, 96][i], cols[(i + 1) % 4], names[i]); }
    $('#scB').innerHTML = `<rect width="400" height="340" fill="#272b2f"/>
      <rect width="400" height="160" fill="#f6dfb8"/><g id="scroll"><g id="stripA">${strip}</g><g id="stripB" display="none">${shops}</g></g>
      <path fill-rule="evenodd" fill="#272b2f" d="M-20 -20H420V170H-20ZM118 62Q200 50 282 62L294 138H106ZM16 72L96 64L88 146H6ZM384 72L304 64L312 146H394Z"/>
      <path d="M0 0H400V54Q200 30 0 54Z" fill="#cfc8b8"/>
      <path d="M60 156Q200 140 340 156V270H60Z" fill="#3d4a44"/><rect x="118" y="130" width="46" height="32" rx="11" fill="#33403a"/><rect x="236" y="130" width="46" height="32" rx="11" fill="#33403a"/>
      <g class="slot" data-who="P" transform="translate(166 182) scale(.92)"></g>
      <path d="M14 340V214Q14 188 40 188H90Q116 188 116 214V340Z" fill="#4a5a52"/><rect x="36" y="150" width="58" height="44" rx="15" fill="#4a5a52"/>
      <path d="M246 340V214Q246 188 272 188H330Q356 188 356 214V340Z" fill="#4a5a52"/><rect x="272" y="132" width="58" height="44" rx="15" fill="#4a5a52"/>
      <g class="slot" data-who="D" transform="translate(301 200) scale(1.18)"></g>
      <path d="M0 340V304Q200 280 400 304V340Z" fill="#16191c"/>
      <rect x="150" y="296" width="76" height="30" rx="6" fill="#0b0d0e" stroke="#c99a2e"/><text x="188" y="307" text-anchor="middle" font-size="6" font-weight="700" font-family="Hanken Grotesk,sans-serif" fill="#8d8a80" letter-spacing="1">TASSAMETRO</text><text id="meter" x="188" y="321" text-anchor="middle" font-size="12" font-weight="800" font-family="Hanken Grotesk,sans-serif" fill="#f5b82e">€ 5,40</text>
      <rect x="196" y="30" width="6" height="16" fill="#16191c"/><rect x="166" y="42" width="66" height="18" rx="7" fill="#16191c"/><rect x="170" y="45" width="58" height="12" rx="5" fill="#7fa3ad"/>
      <g class="charm"><path d="M199 60V78" stroke="#16191c" stroke-width="1"/><path d="M199 76L191 90H195L189 100H209L203 90H207Z" fill="#1e6b4f"/></g>`;
    const arch = (cx) => `<path d="M${cx - 34} 256V152a34 34 0 0168 0V256Z" fill="#5f615f"/><path d="M${cx - 24} 256V156a24 24 0 0148 0V256Z" fill="#7d7f7a"/>`;
    const horse = (x, f) => `<path transform="translate(${x} 34) scale(${f} 1)" d="M-14 0Q-12 -14 -2 -13L0 -24Q9 -26 12 -17L6 -15Q10 -8 9 0Z" fill="#b3aa98"/>`;
    $('#scC').innerHTML = `${SKY}<rect x="198.5" y="2" width="3" height="30" fill="#6b665a"/><rect x="201" y="4" width="7" height="12" fill="#1e8a4f"/><rect x="208" y="4" width="7" height="12" fill="#fff"/><rect x="215" y="4" width="7" height="12" fill="#c9363a"/>
      <rect x="56" y="32" width="288" height="36" fill="#d2c9b8"/>${horse(74, 1)}${horse(326, -1)}<text x="200" y="56" text-anchor="middle" font-size="13" font-weight="700" font-family="Newsreader,serif" fill="#5a5549" letter-spacing="3">MILANO CENTRALE</text>
      <rect x="-10" y="74" width="420" height="182" fill="#d9d1c2"/><rect x="-10" y="64" width="420" height="12" fill="#c2b9a8"/>${arch(95)}${arch(200)}${arch(305)}
      <g fill="#e8e1d2"><rect x="36" y="80" width="14" height="176"/><rect x="140" y="80" width="14" height="176"/><rect x="246" y="80" width="14" height="176"/><rect x="350" y="80" width="14" height="176"/></g>
      <rect y="256" width="400" height="84" fill="#cfc8b8"/><path d="M0 300H400" stroke="#b7af9c" stroke-width="2"/>
      <g id="taxiC"><g transform="translate(236 228) scale(1.25)">${TAXI}</g></g>
      <g class="slot" data-who="P" transform="translate(86 150)"></g><g id="caseC">${CASE}</g><g class="slot" data-who="D" transform="translate(170 150)"></g>`;
  }


  /* ---------- more sets: the bar, the metro ---------- */
  function buildMoreSets() {
    const F = 'font-family="Hanken Grotesk,sans-serif"';
    const bottles = Array.from({ length: 14 }, (_, i) => { const h = i % 3 ? 22 : 27; return `<rect x="${176 + i * 15}" y="${70 - h}" width="8" height="${h}" rx="2" fill="${['#7a2f18', '#1e6b4f', '#c99a2e', '#c9603a', '#2c3a33'][i % 5]}"/>`; }).join('');
    const cups = Array.from({ length: 9 }, (_, i) => `<path d="M${180 + i * 15} 102h9l-1.500 10h-6z" fill="#fff" stroke="#b9b4a4" stroke-width=".8"/>`).join('');
    const menu = [['CAFFÈ', '1,20'], ['CAPPUCCINO', '1,80'], ['BRIOCHE', '1,30'], ['SPREMUTA', '3,50']].map(([a, b], i) => `<text x="28" y="${76 + i * 14}" font-size="8.5" font-weight="700" ${F} fill="#f7f4ec">${a}</text><text x="136" y="${76 + i * 14}" text-anchor="end" font-size="8.5" font-weight="700" ${F} fill="#f7f4ec">${b}</text>`).join('');
    $('#scBar').innerHTML = `<rect width="400" height="340" fill="#f3e6cf"/><rect y="150" width="400" height="152" fill="#e6d3b1"/>
      <rect x="18" y="38" width="128" height="94" rx="4" fill="#1d2420"/><text x="82" y="58" text-anchor="middle" font-size="10" font-weight="800" ${F} fill="#f5b82e" letter-spacing="1.5">BAR PADOVA</text>${menu}
      <rect x="168" y="70" width="222" height="4" fill="#8a5a3a"/>${bottles}<rect x="168" y="112" width="222" height="4" fill="#8a5a3a"/>${cups}
      <g transform="translate(318 132)"><rect width="70" height="80" rx="5" fill="#c9ccd0"/><rect x="5" y="6" width="60" height="16" rx="3" fill="#8f949a"/><circle cx="35" cy="14" r="5" fill="#c9603a"/><rect x="12" y="34" width="12" height="16" fill="#3a3f44"/><rect x="44" y="34" width="12" height="16" fill="#3a3f44"/></g>
      <g id="steam" fill="#fff"><circle cx="336" cy="128" r="6"/><circle cx="351" cy="120" r="8"/><circle cx="366" cy="128" r="6"/></g>
      <g class="slot" data-who="D" transform="translate(262 150)"></g>
      <rect x="150" y="210" width="250" height="14" fill="#efe9de"/><rect x="150" y="224" width="250" height="78" fill="#8a5a3a"/><path d="M190 224V302M260 224V302M330 224V302" stroke="#6f452b" stroke-width="2"/>
      <g transform="translate(350 186)"><rect width="40" height="24" rx="3" fill="#22272b"/><rect x="5" y="4" width="30" height="9" fill="#9fd3b6"/></g>
      <g id="cupBar" display="none" transform="translate(228 198)"><ellipse cx="0" cy="12" rx="13" ry="3.5" fill="#fff" stroke="#b9b4a4"/><path d="M-8 0H8L6 11H-6Z" fill="#fff" stroke="#b9b4a4"/><ellipse cx="0" cy="0.8" rx="7.5" ry="2" fill="#c89a6a"/><path d="M8 2q6 1 -1 6" stroke="#b9b4a4" fill="none"/></g>
      <g id="brBar" display="none" transform="translate(192 204)"><ellipse cx="0" cy="6" rx="15" ry="3.5" fill="#fff" stroke="#b9b4a4"/><path d="M-11 4Q-8 -7 0 -6Q8 -7 11 4Q5 0 0 1Q-5 0 -11 4Z" fill="#d79a4a" stroke="#a8702c"/></g>
      <rect y="302" width="400" height="38" fill="#b9a27c"/><path d="M0 320H400M50 302V340M150 302V340M250 302V340M350 302V340" stroke="#a48d68"/>
      <g class="slot" data-who="P" transform="translate(92 150)"></g>`;
    const wall = `<rect width="400" height="340" fill="#e9e6df"/><path d="M0 130H400M0 164H400M0 198H400M0 232H400M50 106V258M150 106V258M250 106V258M350 106V258" stroke="#d6d2c8"/><rect y="96" width="400" height="10" fill="#d9272e"/><rect x="150" y="56" width="100" height="28" rx="3" fill="#13241b"/><text x="200" y="75" text-anchor="middle" font-size="13" font-weight="800" ${F} fill="#fff" letter-spacing="2">LORETO</text>`;
    const board = `<rect x="268" y="52" width="120" height="36" rx="4" fill="#0b0d0e"/><g font-size="8" font-weight="700" ${F} fill="#f5b82e"><text x="276" y="66">M1 Rho Fiera</text><text x="380" y="66" text-anchor="end">2 min</text><text x="276" y="80">M1 Bisceglie</text><text x="380" y="80" text-anchor="end">6 min</text></g>`;
    const gate = (x) => `<rect x="${x}" y="196" width="16" height="64" rx="3" fill="#7d858c"/><rect x="${x + 1}" y="187" width="14" height="13" rx="3" fill="#22272b"/><rect x="${x + 16}" y="208" width="24" height="40" fill="#bfe0ea" opacity=".6"/>`;
    $('#scM1').innerHTML = `${wall}${board}<rect id="hlBoard" class="hl" x="263" y="47" width="130" height="46" rx="8"/>
      <rect x="16" y="52" width="120" height="34" rx="5" fill="#fff" stroke="#b9b4a4"/><rect x="22" y="58" width="22" height="22" rx="4" fill="#d9272e"/><text x="33" y="73.500" text-anchor="middle" font-size="10" font-weight="800" ${F} fill="#fff">M1</text><g font-size="7.5" font-weight="700" ${F} fill="#13241b"><text x="50" y="67">Rho Fiera</text><text x="50" y="78">Bisceglie</text></g><path d="M112 69h14m-5-5l5 5-5 5" stroke="#13241b" stroke-width="2" fill="none"/>
      <rect id="hlSign" class="hl" x="11" y="47" width="130" height="44" rx="8"/>
      <g transform="translate(14 150)"><rect width="62" height="110" rx="5" fill="#3d4a55"/><rect x="8" y="10" width="46" height="34" rx="3" fill="#9fd3e6"/><rect x="8" y="52" width="30" height="8" rx="2" fill="#e9d94a"/><rect x="8" y="68" width="46" height="6" rx="2" fill="#13241b"/><text x="31" y="98" text-anchor="middle" font-size="7" font-weight="800" ${F} fill="#fff">TESSERE</text></g>
      <rect id="hlMach" class="hl" x="9" y="145" width="72" height="120" rx="8"/>
      <rect y="258" width="400" height="82" fill="#cfcabd"/><rect y="258" width="400" height="5" fill="#b7b1a2"/>
      ${gate(292)}${gate(332)}<rect x="372" y="196" width="16" height="64" rx="3" fill="#7d858c"/><circle id="reader" cx="299" cy="193.500" r="4.500" fill="#e9d94a"/><circle id="hlReader" class="hl" cx="299" cy="193.500" r="13"/>
      <g class="slot" data-who="P" transform="translate(120 150)"></g><g class="slot" data-who="D" transform="translate(215 150)"></g>`;
    const win = Array.from({ length: 5 }, (_, i) => `<rect x="${14 + i * 92}" y="160" width="${i % 2 ? 40 : 62}" height="${i % 2 ? 92 : 46}" rx="5" fill="${i % 2 ? '#e7e2d6' : '#7fa3ad'}" stroke="#13241b" stroke-width="${i % 2 ? 1.500 : 0}"/>`).join('');
    $('#scM2').innerHTML = `${wall}${board}<rect y="236" width="400" height="22" fill="#2b2f33"/>
      <g id="train" class="away"><rect x="-30" y="126" width="470" height="130" rx="12" fill="#f4f1ea" stroke="#13241b" stroke-width="2"/><rect x="-30" y="126" width="470" height="20" fill="#d9272e"/>${win}<rect x="-30" y="244" width="470" height="6" fill="#d9272e"/></g>
      <rect y="258" width="400" height="6" fill="#e9d94a"/><rect y="264" width="400" height="76" fill="#bdb7a8"/>
      <g class="slot" data-who="D" transform="translate(600 150)"></g><g class="slot" data-who="P" transform="translate(110 150)"></g>`;
  }

  /* ---------- acting: gestures, faces, feelings, camera ---------- */
  const A = { D: {}, P: {} };
  const MOODS = {                                                    // sm smile curve, by brow lift, br brow tilt, ey eye openness, bl blush, bn bounce, o open mouth
    neutral: { sm: 0.35, by: 0, br: 0, ey: 1, bl: 0, bn: 0, o: 0 }, smile: { sm: 0.95, by: -0.6, br: 0, ey: 0.9, bl: 0.35, bn: 0, o: 0 },
    laugh: { sm: 1.3, by: -1.6, br: 0, ey: 0.28, bl: 0.6, bn: 1, o: 0 }, surprise: { sm: 0, by: -3.6, br: 0, ey: 1.28, bl: 0, bn: 0, o: 1 },
    worry: { sm: -0.7, by: -1.2, br: 15, ey: 1, bl: 0, bn: 0, o: 0 }, strain: { sm: -1, by: 1.4, br: -15, ey: 0.42, bl: 0.55, bn: 0, o: 0 },
    proud: { sm: 0.85, by: -2, br: 0, ey: 0.8, bl: 0.2, bn: 0, o: 0 }, think: { sm: 0.05, by: -1.2, br: 7, ey: 1, bl: 0, bn: 0, o: 0 },
  };
  function people() {
    for (const who of ['D', 'P']) {
      const g = $('#p' + who), q = (s) => g.querySelector(s); g.innerHTML = bust(lookOf(who));
      A[who] = { el: g, arm: { L: q('.aL'), R: q('.aR') }, hand: { L: q('.hL'), R: q('.hR') }, mouth: q('.mouth'), teeth: q('.teeth'), smile: q('.smile'), face: q('.face'), nose: q('.nose'), earL: q('.earL'), earR: q('.earR'), head: q('.head'), brows: q('.brows'), bL: q('.bL'), bR: q('.bR'), blush: [...g.querySelectorAll('.blush')], eyes: [...g.querySelectorAll('.eye')], prop: q('.prop'),
        L: [-38, 72], R: [38, 72], ti: 0, tn: 0, my: 1.2, mx: 5, g: 'rest', hold: '', over: null, talk: false, mood: 'neutral', mv: { ...MOODS.neutral } };
    }
  }
  function pose(who, t) {
    const car = S.scene === 'B', drv = who === 'D', wheel = car && drv, a0 = A[who], el = t - (a0.gt0 || 0), slow = Math.sin(t * 2.2);
    const counter = { Bar: 1, Deli: 1, Com: 1, Med: 1 }[S.scene]; // behind a counter or a desk, the hands rest on it
    const rest = car ? (drv ? { L: [-20, 60], R: [20, 60] } : { L: [-15, 68], R: [15, 68] }) : counter && drv ? { L: [-28, 54], R: [28, 54] } : { L: [-38, 72], R: [38, 72] };
    const p = { L: rest.L, R: rest.R, hL: '', hR: '', brow: 0, tilt: 0, up: 0 };
    let g = a0.g === 'rest' && a0.hold ? a0.hold : a0.g;
    if (g === 'meter' && !car) g = 'open';
    // keep it casual: a gesture is one short beat at the start of a line, then the hands settle; at the wheel only a few lines get one
    if (!{ lift: 1, reach: 1, pos: 1, receipt: 1, card: 1, cash: 1, phone: 1, type: 1, machine: 1, serve: 1, sip: 1, keyboard: 1, stamp: 1, steth: 1, ticket: 1, pkg: 1, giveDoc: 1, givePaper: 1, write: 1, givePkg: 1, weigh: 1 }[g]) {
      if (wheel && !{ point: 1, meter: 1, pinch: 1 }[g]) g = 'rest';
      else if (el > (wheel ? 1.6 : g === 'welcome' ? 2.8 : 2.2)) g = 'rest';
    }
    switch (g) {
      case 'open': p.R = [46, 40 + slow]; p.hR = 'open'; if (!wheel) { p.L = [-46, 40 + slow]; p.hL = 'open'; } p.brow = -1.5; p.up = -1; break;
      case 'pinch': p.R = [32, 8 + 3 * Math.sin(t * 6)]; p.hR = 'pinch'; p.brow = -2; p.tilt = 3; break;
      case 'point': p.L = [-60, -6]; p.hL = 'point'; p.tilt = -4; p.brow = -1; break;
      case 'pointR': p.R = [62, 4]; p.hR = 'point'; p.tilt = 4; p.brow = -1; break;
      case 'pointDown': p.L = [-58, 58]; p.hL = 'point'; p.tilt = -3; break;
      case 'chest': p.R = [9, 36]; p.brow = -1; break;
      case 'calm': p.R = [32, 48 + 2 * slow]; p.hR = 'open'; break;
      case 'wave': p.R = [48 + 5 * Math.sin(t * 7), -30]; p.hR = 'open'; p.brow = -1.5; break;
      case 'welcome': p.R = el < 1.2 ? [48 + 5 * Math.sin(t * 7), -30] : [58, 26]; p.hR = 'open'; p.brow = -1.5; break;
      case 'reach': p.L = [-62, 70]; p.hL = 'open'; p.tilt = -5; p.up = 1; break;
      case 'lift': p.L = [-58, 60]; p.R = [-24, 58]; p.up = 3 + Math.abs(Math.sin(t * 5)) * 1.2; p.tilt = -7; break;
      case 'drink': p.R = [14, -4]; p.hR = 'glass'; p.tilt = 3; break;
      case 'ear': p.R = [25, -30]; p.hR = 'open'; p.tilt = 6; break;
      case 'watch': p.L = [-12, 36]; p.R = [-4, 32]; p.tilt = -3; break;
      case 'meter': p.L = [-56, 64]; p.hL = 'point'; p.tilt = -3; break;
      case 'money': p.R = [32 + 1.5 * Math.sin(t * 10), 12]; p.hR = 'pinch'; break;
      case 'pos': p.L = [-36, 30]; p.hL = 'pos'; break;
      case 'receipt': p.L = [-44, 26]; p.hL = 'paper'; break;
      case 'card': p.R = [40, 30 + 1.5 * Math.sin(t * 6)]; p.hR = 'card'; break;
      case 'cash': p.R = [40, 30]; p.hR = 'cash'; break;
      case 'phone': p.R = [14, 30]; p.hR = 'phone'; break;
      case 'type': p.R = [14, 30 + Math.sin(t * 16) * 0.8]; p.hR = 'phone'; p.L = [-2, 36 + Math.sin(t * 14) * 1.5]; break;
      case 'machine': p.R = [54, 6 + Math.sin(t * 8)]; p.L = [34, 30]; p.tilt = 5; break;
      case 'serve': p.L = [-34, 50]; p.hL = 'open'; break;
      case 'sip': p.R = [9, -8]; p.hR = 'cup'; p.tilt = -4; break;
      case 'talk': if (!car) p.R = [40, 58 + 1.5 * slow]; break;
      case 'ticket': p.R = [40, 4]; p.hR = 'paper'; p.brow = -1; break;
      case 'weigh': p.L = [-40, 44]; p.hL = 'pkg'; p.tilt = -3; break;
      case 'givePkg': p.L = [-62, 36]; p.hL = 'pkg'; p.tilt = -4; break;
      case 'giveC': p.L = [-60, 40]; p.hL = 'cheese'; p.tilt = -4; break;
      case 'giveP': p.L = [-58, 30]; p.hL = 'pinch'; p.tilt = -4; break;
      case 'pkg': p.R = [34, 66]; p.hR = 'pkg'; break;
      case 'keyboard': p.L = [-16, 58 + Math.sin(t * 15) * 1.2]; p.R = [12, 58 + Math.cos(t * 13) * 1.2]; p.tilt = 3; break;
      case 'stamp': p.R = [30, 30 - 12 * Math.abs(Math.sin(t * 6))]; p.hR = 'stamp'; break;
      case 'giveDoc': p.R = [60, 34]; p.hR = 'doc'; p.tilt = 4; break;
      case 'givePaper': p.R = [60, 34]; p.hR = 'paper'; p.tilt = 4; break;
      case 'write': p.R = [26, 60 + Math.sin(t * 12) * 1.2]; p.hR = 'pen'; p.tilt = 5; break;
      case 'steth': p.L = [-58, 22]; p.hL = 'steth'; p.tilt = -5; break;
      case 'keys': p.R = [44, 20 + 2 * Math.sin(t * 5)]; p.hR = 'keys'; p.brow = -1; break;
    }
    return p;
  }
  let scrollX = 0, lastT = 0;
  const CC = { x: 12, y: 262, tx: 12, ty: 262, s: 1, op: 1, top: 1 };   // the suitcase at the station
  const caseTo = (x, y) => { CC.tx = x; CC.ty = y; };
  function frame(ms) {
    const t = ms / 1000, dt = Math.min(0.05, t - lastT); lastT = t;
    if (S.alive) {
      for (const who of ['D', 'P']) {
        const a = A[who]; if (!a.el) continue;
        const p = pose(who, t), talk = a.talk && !S.paused, M = MOODS[a.mood] || MOODS.neutral, mv = a.mv;
        for (const k in mv) mv[k] += (M[k] - mv[k]) * 0.14;
        for (const k of ['L', 'R']) {
          a[k] = [a[k][0] + (p[k][0] - a[k][0]) * 0.2, a[k][1] + (p[k][1] - a[k][1]) * 0.2];
          const sx = k === 'L' ? -30 : 30, hx = a[k][0], hy = a[k][1];
          a.arm[k].setAttribute('d', `M${sx} 12Q${((sx + hx) / 2 + (k === 'L' ? -9 : 9)).toFixed(1)} ${((12 + hy) / 2 + 9).toFixed(1)} ${hx.toFixed(1)} ${hy.toFixed(1)}`);
          a.hand[k].setAttribute('transform', `translate(${hx.toFixed(1)} ${hy.toFixed(1)})`);
          if (a.hand[k].dataset.fx !== p['h' + k]) a.hand[k].dataset.fx = p['h' + k];
        }
        a.ti += (p.tilt + (talk ? Math.sin(t * 3) * 1.3 : 0) - a.ti) * 0.15;
        // turn towards the other person; in the car the driver glances back and uses the mirror
        const car = S.scene === 'B', want = a.over != null ? a.over : S.intro ? 0 : who === 'D' ? (car ? (talk ? -0.85 : -0.3) : -1) : car ? 0.75 : 1;
        a.tn += (want - a.tn) * 0.08;
        const tn = a.tn, up = p.up - Math.abs(Math.sin(t * 9)) * 1.6 * mv.bn;
        a.head.setAttribute('transform', `translate(${(tn * 2.5).toFixed(2)} ${up.toFixed(2)}) rotate(${(a.ti + tn * 3).toFixed(2)} 0 -10)`);
        a.face.setAttribute('transform', `translate(${(tn * 6).toFixed(2)} 0) scale(${(1 - Math.abs(tn) * 0.12).toFixed(3)} 1)`);
        a.nose.setAttribute('transform', `scale(${tn < 0 ? 1 : -1} 1)`);
        a.earL.setAttribute('display', tn < -0.5 ? 'none' : 'inline'); a.earR.setAttribute('display', tn > 0.5 ? 'none' : 'inline');
        // feelings: brows, eyes, cheeks, the resting mouth
        a.brows.setAttribute('transform', `translate(0 ${((talk ? p.brow * 0.6 : 0) + mv.by).toFixed(2)})`);
        a.bL.setAttribute('transform', `rotate(${(-mv.br).toFixed(1)} -8 -45)`); a.bR.setAttribute('transform', `rotate(${mv.br.toFixed(1)} 8 -45)`);
        a.blush.forEach((b) => b.setAttribute('opacity', (mv.bl * 0.5).toFixed(2)));
        let ty = mv.o > 0.5 ? 2.7 : 1.2, tx = mv.o > 0.5 ? 2.9 : 5;
        if (talk && a.say) {                                         // lip-sync: loudness of the recording + the vowel being said
          const sy = a.say, env = sy.key && ENV[sy.key], playing = env && !player.paused && player.duration;
          const prog = playing ? player.currentTime / player.duration : Math.min(1, (ms - sy.t0) / sy.dur);
          const ch = (sy.text[Math.floor(prog * sy.text.length)] || ' ').toLowerCase();
          const V = { a: [4.8, 1], à: [4.8, 1], e: [5.5, 0.62], è: [5.5, 0.7], é: [5.5, 0.62], i: [5.7, 0.4], ì: [5.7, 0.4], o: [3.5, 0.85], ò: [3.5, 0.9], u: [2.9, 0.55], ù: [2.9, 0.55] }[ch];
          const amp = playing ? (+env[Math.min(env.length - 1, Math.floor(player.currentTime / 0.04))] || 0) / 9 : /[ .,;:!?…]/.test(ch) ? 0 : V ? 0.9 : /[mbp]/.test(ch) ? 0.05 : 0.4;
          if (who === capWho) lightWords(prog);
          while (sy.beats && sy.beats.length && prog >= sy.beats[0].f) sy.beats.shift().go();   // actions land on the word they belong to
          tx = V ? V[0] : /[mbp]/.test(ch) ? 4.6 : 4.4; ty = 0.9 + amp * 5 * (V ? 0.5 + 0.5 * V[1] : 0.55);
        }
        a.my += (ty - a.my) * 0.5; a.mx += (tx - a.mx) * 0.35;
        const shut = a.my < 1.55;
        a.mouth.setAttribute('ry', a.my.toFixed(2)); a.mouth.setAttribute('rx', a.mx.toFixed(2)); a.mouth.setAttribute('opacity', shut ? 0 : 1);
        a.smile.setAttribute('display', shut ? 'inline' : 'none'); a.smile.setAttribute('d', `M-5.2 ${(-20.5 - mv.sm * 0.9).toFixed(2)}Q0 ${(-20.5 + mv.sm * 2.7).toFixed(2)} 5.2 ${(-20.5 - mv.sm * 0.9).toFixed(2)}`);
        a.teeth.setAttribute('x', (-a.mx * 0.62).toFixed(2)); a.teeth.setAttribute('width', (a.mx * 1.24).toFixed(2)); a.teeth.setAttribute('y', (-20.5 - a.my + 0.5).toFixed(2)); a.teeth.setAttribute('height', a.my > 2.3 ? Math.min(1.7, a.my * 0.42).toFixed(2) : 0);
        const blink = (t + (who === 'D' ? 0 : 1.3)) % 3.7 < 0.13, look = tn * 1.3, lookY = a.hold === 'phone' || a.hold === 'type' ? 1.6 : car && who === 'D' && !talk ? -1 : 0;
        a.eyes.forEach((e, i) => { e.setAttribute('ry', blink ? 0.5 : (2.6 * mv.ey).toFixed(2)); e.setAttribute('cx', (i ? 7.5 : -7.5) + look); e.setAttribute('cy', -37 + lookY); });
      }
      if (S.walk) {                                                  // someone walking across the set
        const w = S.walk, k = Math.min(1, (ms - w.t0) / w.dur), e = k * k * (3 - 2 * k), v = (i) => w.from[i] + (w.to[i] - w.from[i]) * e, x = v(0), sc = v(2), y = v(1) + (k < 1 ? -Math.abs(Math.sin(ms / 130)) * 3 : 0);
        w.el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${sc.toFixed(3)})`);
        if (w.luggage) { CC.x = CC.tx = x - 74 * sc; CC.y = CC.ty = y + 112 * sc; CC.s = sc; }
        if (k >= 1) { S.walk = null; w.done(); }
      }
      CC.x += (CC.tx - CC.x) * 0.12; CC.y += (CC.ty - CC.y) * 0.12; CC.op += (CC.top - CC.op) * 0.15;
      $('#caseC').setAttribute('transform', `translate(${CC.x.toFixed(1)} ${CC.y.toFixed(1)}) scale(${CC.s})`); $('#caseC').setAttribute('opacity', CC.op.toFixed(2));
      if (S.steer && A.D.el) { const k = (ms - S.steer) / 1500; A.D.prop.setAttribute('transform', `rotate(${k < 1 ? (Math.sin(k * Math.PI * 2) * -30).toFixed(1) : 0} 0 66)`); if (k >= 1) S.steer = 0; }
      if (S.scene === 'B' && !S.paused) { scrollX = (scrollX + dt * (S.stage <= 3 ? 10 : 60)) % 400; $('#scroll').setAttribute('transform', `translate(${(-scrollX).toFixed(1)} 0)`); }
    }
      if (S.alive) S.raf = requestAnimationFrame(frame);
  }
  function walk(sel, from, to, dur, luggage) { return new Promise((done) => { S.walk = { el: $(sel), from, to, dur, luggage, done, t0: performance.now() }; }); }


  /* ---------- the first month: the deli counter, the registry office, the doctor's room, a flat ---------- */
  function buildLifeSets() {
    const F = 'font-family="Hanken Grotesk,sans-serif"';
    const floor = (y, c1, c2) => `<rect y="${y}" width="400" height="${340 - y}" fill="${c1}"/>` + Array.from({ length: 8 }, (_, i) => `<path d="M${i * 56} ${y}V340" stroke="${c2}" stroke-width="1.2"/>`).join('') + `<path d="M0 ${y + 18}H400" stroke="${c2}"/>`;
    // the supermarket's deli counter: hams and salami hanging, the slicer, the glass case, the scale, the queue number
    const hams = [40, 92, 144, 196].map((x) => `<path d="M${x} 58V70" stroke="#8a7f6c"/><path d="M${x - 10} 72Q${x} 66 ${x + 10} 72L${x + 7} 112Q${x} 122 ${x - 7} 112Z" fill="#a8452f"/><path d="M${x - 6} 106Q${x} 114 ${x + 6} 106" fill="none" stroke="#f1d2b8" stroke-width="3"/>`).join('');
    const salami = [66, 118, 170].map((x) => `<path d="M${x} 58V68" stroke="#8a7f6c"/><rect x="${x - 4}" y="68" width="8" height="34" rx="4" fill="#6b2a22"/>`).join('');
    const inCase = `<circle cx="180" cy="242" r="20" fill="#f0a9a7"/>${Array.from({ length: 7 }, (_, i) => `<circle cx="${171 + (i * 7) % 20}" cy="${233 + Math.floor(i / 2) * 7}" r="1.6" fill="#fbe6e2"/>`).join('')}<ellipse cx="236" cy="246" rx="22" ry="9" fill="#7a2f28"/><path d="M216 246H256" stroke="#f3d6c9" stroke-width="1" stroke-dasharray="2 4"/><path d="M276 258L306 258L292 232Z" fill="#f1d38a" stroke="#c99a2e"/><path d="M318 256Q336 230 356 256Z" fill="#f3b7a8"/><path d="M322 252Q338 238 352 252" fill="none" stroke="#fbe0d6" stroke-width="2"/>`;
    const tags = [180, 236, 290, 338].map((x) => `<rect x="${x - 11}" y="262" width="22" height="9" rx="1" fill="#fff" stroke="#c9c2b0" stroke-width=".6"/>`).join('');
    $('#scDeli').innerHTML = `<rect width="400" height="340" fill="#eef0ea"/><rect y="0" width="400" height="44" fill="#1e6b4f"/><text x="200" y="28" text-anchor="middle" font-size="13" font-weight="800" ${F} fill="#fff" letter-spacing="3">SALUMERIA · FORMAGGI</text>
      <path d="M20 58H214" stroke="#8a7f6c" stroke-width="2"/>${hams}${salami}
      <g transform="translate(300 58)"><rect width="88" height="44" rx="5" fill="#13241b"/><text x="44" y="15" text-anchor="middle" font-size="7" font-weight="700" ${F} fill="#9fb5a9" letter-spacing="1">SERVIAMO IL</text><text id="dnum" x="44" y="36" text-anchor="middle" font-size="19" font-weight="800" ${F} fill="#ff6a46">46</text></g>
      <rect id="hlNum" class="hl" x="295" y="53" width="98" height="54" rx="8"/>
      <g transform="translate(330 150)"><rect x="0" y="34" width="58" height="22" rx="3" fill="#c9ccd0"/><circle cx="26" cy="22" r="22" fill="#dfe3e7" stroke="#9aa3ab" stroke-width="2"/><circle cx="26" cy="22" r="4" fill="#9aa3ab"/><path d="M44 30L58 10" stroke="#7d858c" stroke-width="4" stroke-linecap="round"/></g>
      <g class="slot" data-who="D" transform="translate(250 150)"></g>
      <path d="M150 192L400 192V204H150Z" fill="#cfe7ef" opacity=".85"/><rect x="150" y="204" width="250" height="66" fill="#eaf4f6" stroke="#9fb6bf"/>${inCase}${tags}<rect x="150" y="270" width="250" height="34" fill="#7d8f86"/><path d="M150 287H400" stroke="#6b7d74"/>
      <g transform="translate(330 170)"><rect width="56" height="22" rx="3" fill="#3a3f44"/><rect x="5" y="4" width="46" height="11" rx="2" fill="#bfe8d0"/><text id="dscale" x="28" y="13" text-anchor="middle" font-size="7.5" font-weight="800" ${F} fill="#13241b">0,000 kg</text></g>
      <rect id="hlScale" class="hl" x="325" y="165" width="66" height="32" rx="6"/>
      <g id="pkgD" display="none" transform="translate(292 186)"><rect x="-16" y="-8" width="32" height="10" rx="3" fill="#fbf7ee" stroke="#c9c2b0"/><path d="M-16 -3H16" stroke="#c9603a" stroke-width="1.6"/></g>
      <g id="cheeseD" display="none" transform="translate(236 190)"><path d="M-12 2L12 2L6 -11Z" fill="#f1d38a" stroke="#c99a2e" stroke-width="1.2"/></g>
      ${floor(304, '#d9d4c7', '#c9c2b2')}
      <g transform="translate(16 140)"><rect x="8" y="30" width="6" height="134" fill="#9aa3ab"/><rect x="0" y="0" width="22" height="34" rx="4" fill="#c9363a"/><rect x="5" y="26" width="12" height="10" fill="#fff"/></g>
      <g class="slot" data-who="P" transform="translate(92 150)"></g>`;
    // the registry office (Anagrafe): the board with the numbers, the flags, the clerk's desk
    const stars = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return `<circle cx="${(372 + Math.cos(a) * 8).toFixed(1)}" cy="${(112 + Math.sin(a) * 8).toFixed(1)}" r="1.3" fill="#f5c400"/>`; }).join('');
    $('#scCom').innerHTML = `<rect width="400" height="340" fill="#e8ece9"/><rect y="206" width="400" height="98" fill="#d5dcd8"/>
      <rect x="128" y="18" width="150" height="30" rx="3" fill="#1d3557"/><text x="203" y="38" text-anchor="middle" font-size="13" font-weight="800" ${F} fill="#fff" letter-spacing="3">ANAGRAFE</text>
      <g transform="translate(14 62)"><rect width="104" height="46" rx="5" fill="#13241b"/><text x="52" y="15" text-anchor="middle" font-size="6.5" font-weight="700" ${F} fill="#9fb5a9" letter-spacing="1">NUMERO · SPORTELLO</text><text id="cnum" x="52" y="36" text-anchor="middle" font-size="15" font-weight="800" ${F} fill="#ff6a46">C 026 → 3</text></g>
      <rect id="hlCnum" class="hl" x="9" y="57" width="114" height="56" rx="8"/>
      <circle cx="312" cy="70" r="15" fill="#fff" stroke="#6b7d74" stroke-width="2"/><path d="M312 70V60M312 70L319 74" stroke="#13241b" stroke-width="2" stroke-linecap="round"/>
      <rect x="338" y="40" width="2.5" height="170" fill="#8a7f6c"/><rect x="340" y="44" width="8" height="40" fill="#1e8a4f"/><rect x="348" y="44" width="8" height="40" fill="#fff"/><rect x="356" y="44" width="8" height="40" fill="#c9363a"/>
      <rect x="362" y="96" width="2.5" height="114" fill="#8a7f6c"/><rect x="356" y="100" width="32" height="24" fill="#20409a"/>${stars}
      <rect x="160" y="168" width="44" height="30" rx="2" fill="#2b2f33"/><rect x="180" y="198" width="6" height="8" fill="#2b2f33"/>
      <g class="slot" data-who="D" transform="translate(252 150)"></g>
      <rect x="146" y="204" width="258" height="10" fill="#8a6f50"/><rect x="150" y="214" width="250" height="90" fill="#a98d6c"/><rect x="250" y="226" width="42" height="18" rx="2" fill="#fbf7ee"/><text x="271" y="238.5" text-anchor="middle" font-size="8" font-weight="800" ${F} fill="#13241b">4</text>
      <g id="formC" display="none" transform="translate(206 198)"><rect x="-14" y="-4" width="28" height="9" fill="#fff" stroke="#c9c2b0" stroke-width=".8"/></g>
      <g id="docsC" display="none" transform="translate(236 198)"><rect x="-6" y="-5" width="12" height="9" rx="1" fill="#6b1f2a"/><rect x="8" y="-4" width="20" height="8" fill="#fff" stroke="#c9c2b0" stroke-width=".8"/></g>
      ${floor(304, '#cfd6d2', '#bec6c1')}
      <g transform="translate(20 236)"><rect x="0" y="34" width="30" height="34" rx="3" fill="#c9603a"/><path d="M15 34Q0 10 6 0M15 34Q15 6 18 -2M15 34Q30 12 28 2" fill="none" stroke="#2f6b55" stroke-width="5" stroke-linecap="round"/></g>
      <g class="slot" data-who="P" transform="translate(96 150)"></g>`;
    // the doctor's room: a window on the rooftops, the diplomas, the couch, the desk
    $('#scMed').innerHTML = `<rect width="400" height="340" fill="#eef1f3"/><rect y="206" width="400" height="98" fill="#e1e7ea"/>
      <rect x="292" y="36" width="96" height="112" fill="#cfe5ee" stroke="#fff" stroke-width="6"/><path d="M292 148V112H306V98H322V116H338V92H354V120H370V104H388V148Z" fill="#a9bcc4"/><path d="M340 36V148M292 92H388" stroke="#fff" stroke-width="4"/>
      <g fill="#fff" stroke="#b9b4a4" stroke-width="2"><rect x="36" y="44" width="46" height="34"/><rect x="92" y="44" width="46" height="34"/></g><path d="M44 56H74M44 64H66M100 56H130M100 64H122" stroke="#c9c2b0" stroke-width="2"/>
      <rect x="20" y="186" width="124" height="14" rx="5" fill="#8fb3a6"/><rect x="26" y="200" width="6" height="64" fill="#9aa3ab"/><rect x="132" y="200" width="6" height="64" fill="#9aa3ab"/><rect x="28" y="180" width="40" height="8" rx="3" fill="#fbf7ee"/>
      <rect x="216" y="168" width="40" height="28" rx="2" fill="#2b2f33"/><rect x="233" y="196" width="6" height="10" fill="#2b2f33"/>
      <g class="slot" data-who="D" transform="translate(282 150)"></g>
      <rect x="196" y="204" width="204" height="10" fill="#c7b299"/><rect x="206" y="214" width="184" height="90" fill="#b49a7c"/><rect x="334" y="190" width="10" height="16" rx="2" fill="#9fd3e6"/><rect x="350" y="194" width="22" height="10" rx="2" fill="#fbf7ee"/>
      ${floor(304, '#cfd5d8', '#bec5c9')}
      <g class="slot" data-who="P" transform="translate(120 150)"></g>`;
    // a two-room flat to rent: the window on Milan, the radiator, the corridor, the kitchenette, a sofa
    const roofs = '<path d="M50 160V128H66V116H86V132H104V108H122V126H140V112H158V136H176V160Z" fill="#b9c8cf"/><path d="M58 126H62M92 118H96M110 116H114M146 122H150" stroke="#e8f1f4" stroke-width="3"/>';
    $('#scCasa').innerHTML = `<rect width="400" height="340" fill="#f3ede2"/><path d="M200 0V26" stroke="#8a7f6c" stroke-width="1.5"/><path d="M186 26H214L208 40H192Z" fill="#c99a2e"/>
      <rect x="40" y="44" width="146" height="146" fill="#d6e8ef"/>${roofs}<rect x="40" y="44" width="146" height="146" fill="none" stroke="#fff" stroke-width="7"/><path d="M113 44V190M40 118H186" stroke="#fff" stroke-width="4"/>
      <path d="M44 160H182M44 172H182" stroke="#2b2f33" stroke-width="1.6"/><path d="${Array.from({ length: 12 }, (_, i) => `M${50 + i * 11.5} 160V190`).join('')}" stroke="#2b2f33" stroke-width="1.2"/>
      <rect id="hlWin" class="hl" x="34" y="38" width="158" height="158" rx="6"/>
      <rect x="54" y="198" width="118" height="30" rx="3" fill="#ece7dc" stroke="#cfc9bb"/><path d="${Array.from({ length: 10 }, (_, i) => `M${64 + i * 10.5} 202V224`).join('')}" stroke="#d6cfc0" stroke-width="2"/>
      <rect id="hlRad" class="hl" x="48" y="192" width="130" height="42" rx="6"/>
      <rect x="206" y="64" width="60" height="240" fill="#d8cdb9"/><rect x="214" y="72" width="44" height="232" fill="#b7a98f"/>
      <rect id="hlDoor" class="hl" x="200" y="58" width="72" height="250" rx="6"/>
      <rect x="300" y="64" width="100" height="44" fill="#d9e3dc" stroke="#c3cec6"/><path d="M350 64V108" stroke="#c3cec6"/><rect x="300" y="184" width="100" height="10" fill="#8a6f50"/><rect x="300" y="194" width="100" height="110" fill="#e3e9e4" stroke="#c3cec6"/><path d="M350 194V304" stroke="#c3cec6"/><rect x="318" y="178" width="26" height="6" rx="2" fill="#2b2f33"/><rect x="360" y="226" width="30" height="30" rx="4" fill="#fff" stroke="#c3cec6"/><circle cx="375" cy="241" r="10" fill="#cfe5ee" stroke="#9aa3ab"/>
      <rect id="hlKitchen" class="hl" x="294" y="58" width="104" height="250" rx="6"/>
      <g class="slot" data-who="D" transform="translate(270 150)"></g>
      ${floor(300, '#c9a77c', '#b8956a')}
      <g transform="translate(-6 236)"><rect x="0" y="16" width="78" height="40" rx="8" fill="#5c80a8"/><rect x="0" y="0" width="78" height="22" rx="8" fill="#6d8fb5"/><rect x="0" y="54" width="6" height="12" fill="#2b2f33"/><rect x="70" y="54" width="6" height="12" fill="#2b2f33"/></g>
      <g class="slot" data-who="P" transform="translate(120 150)"></g>`;
  }
  const setNum = (n) => { $('#dnum').textContent = n; };
  const setScale = (kg) => { $('#dscale').textContent = `${kg} kg`; };
  const setDesk = (t) => { $('#cnum').textContent = t; };
  const CAMS = { A: { D: [134, 128, 1.5], P: [106, 128, 1.5] }, B: { D: [272, 172, 1.35], P: [205, 160, 1.5] }, C: { D: [142, 128, 1.5], P: [114, 128, 1.5] }, Bar: { D: [192, 128, 1.35], P: [162, 128, 1.35] }, Deli: { D: [250, 128, 1.35], P: [100, 128, 1.35] }, Com: { D: [252, 128, 1.35], P: [104, 128, 1.35] }, Med: { D: [282, 128, 1.35], P: [128, 128, 1.35] }, Casa: { D: [270, 128, 1.4], P: [124, 128, 1.4] }, M1: { D: [182, 128, 1.45], P: [152, 128, 1.45] }, M2: { P: [120, 128, 1.3] } };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // The part of the 400 × 340 set the screen shows: the scene is cropped to fill a phone, which is taller.
  function view() {
    const el = $('#scene'), w = el.clientWidth || 400, h = el.clientHeight || 340, k = Math.max(w / 400, h / 340);
    const vw = Math.min(400, w / k), vh = Math.min(340, h / k);
    return { vw, vh, ox: (400 - vw) / 2, oy: (340 - vh) / 2 };
  }
  // The camera moves to whoever speaks; with no one, it frames both. On a tall
  // screen the crop already brings them closer, so it zooms in less.
  function cam(who) {
    const set = CAMS[S.scene] || {}, v = view();
    let c = Array.isArray(who) ? who : who && set[who];
    if (!c && !who && set.D && set.P) c = [(set.D[0] + set.P[0]) / 2, (set.D[1] + set.P[1]) / 2, 1];
    let s = 1, tx = 0, ty = 0;
    if (c) {
      s = 1 + (c[2] - 1) * (v.vw / 400);
      tx = clamp(200 - s * c[0], v.ox + v.vw - 400 * s, v.ox);
      ty = clamp(118 - s * c[1], v.oy + v.vh - 340 * s, v.oy);
    }
    $('#cam').style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${s.toFixed(3)})`;
  }
  async function setScene(sc, instant) {
    if (sc === S.scene) return false;
    if (!instant) { $('#fade').classList.add('on'); await wait(380); }
    S.scene = sc; setCap('D', '', ''); $$('.sc').forEach((g) => g.setAttribute('display', g.id === 'sc' + sc ? 'inline' : 'none'));
    for (const who of ['D', 'P']) { const slot = $(`#sc${sc} .slot[data-who=${who}]`); if (slot) slot.appendChild($('#p' + who)); }
    A.D.prop.innerHTML = sc === 'B' ? '<circle cx="0" cy="66" r="25" fill="none" stroke="#0b0d0e" stroke-width="7"/><path d="M-24 66H24M0 66V90" stroke="#0b0d0e" stroke-width="6"/><circle cx="0" cy="66" r="7" fill="#0b0d0e"/>' : '';
    $('#cam').classList.add('snap'); cam(null); void $('#cam').getBoundingClientRect(); $('#cam').classList.remove('snap');
    if (!instant) $('#fade').classList.remove('on');
    return true;
  }
  async function stageView(instant) {
    const ep = E(), changed = await setScene(ep.scene(S.stage), instant);
    opts.onProgress(Math.min(1, S.stage / (ep.end || L().main.length - 1)));
    if (S.ep === 'taxi') {
      $('#stripA').setAttribute('display', S.stage === 6 ? 'none' : 'inline'); $('#stripB').setAttribute('display', S.stage === 6 ? 'inline' : 'none');
      $('#meter').textContent = '€ ' + (S.stage >= ARR - 1 ? '14,50' : (5.4 + Math.max(0, S.stage - 2) * 1.4).toFixed(2).replace('.', ','));
    }
    if (changed && !instant) await wait(1000);
  }
  let wideT = 0, capWho = '', capWords = [], capLit = -1;
  function lightWords(frac) { let n = 0; while (n < capWords.length && capWords[n].end <= frac + 0.03) n++; if (n === capLit) return; capLit = n; capWords.forEach((w, i) => w.el.classList.toggle('lit', i <= n)); }
  function indexWords(who, it) { let pos = 0; const len = Math.max(1, it.length); capLit = -1; capWho = who; capWords = $$('#cap u').map((el) => { pos += el.textContent.length + 1; return { el, end: pos / len }; }); }
  function setCap(who, it, en) {
    const c = $('#cap'); c.hidden = !it; c.classList.remove('open', 'heard'); c.classList.toggle('me', who === 'P'); c.classList.toggle('narr', who === 'N');
    c.innerHTML = `<b>${who === 'N' ? E().series : who === 'P' ? (S.mode === 'demo' ? ME[S.g] : 'Tu') : NPC().name}</b><span>${(it || '').split(' ').map((w) => `<u>${esc(w)}</u>`).join(' ')}</span>${en ? `<i>${esc(en)}</i>` : ''}`;
  }
  function narr(it, en) { setCap('N', it, en); $$('#cap u').forEach((u) => u.classList.add('lit')); }
  async function titleCard(n, title, sub, run) {                     // chapter card, like a film
    const el = $('#title'); el.innerHTML = `<small>${E().series}</small><b>Capitolo ${n}</b><h2>${title}</h2><span>${sub}</span>`;
    el.classList.add('on'); await wait(2600); if (run === S.run) el.classList.remove('on'); await wait(500);
  }
  async function speak(who, it, en, g, fn, key, beats, camTo) {
    const a = A[who]; clearTimeout(wideT); a.say = { text: it, key, t0: performance.now(), dur: 500 + it.length * 62, beats: beats || [] };
    setCap(who, it, en); indexWords(who, it); cam(camTo || who); a.talk = true; a.g = g || 'talk'; a.gt0 = performance.now() / 1000;
    try { await fn(); } finally { (a.say.beats || []).forEach((b) => b.go()); a.say.beats = []; a.talk = false; a.g = 'rest'; capWords.forEach((w) => w.el.classList.add('lit')); wideT = setTimeout(() => cam(null), 900); }
  }

  /* ---------- the chapters ---------- */
  const now = () => performance.now() / 1000;
  const act = (who, g) => { A[who].g = g; A[who].gt0 = now(); };
  function hl(sel) { $$('.hl.on').forEach((e) => e.classList.remove('on')); if (sel) { const e = $(sel); e.classList.add('on'); setTimeout(() => e.classList.remove('on'), 2600); } }
  const showEl = (sel, on) => $(sel).setAttribute('display', on ? 'inline' : 'none');
  function tap(sel, autoMs) {                                        // wait for a tap; the demo taps by itself
    return new Promise((res) => { const el = $(sel); if (!el) return res(); let t = 0; const go = () => { clearTimeout(t); res(); }; el.addEventListener('click', go, { once: true }); if (S.mode === 'demo') t = setTimeout(() => el.click(), autoMs); });
  }
  async function phoneBooking(run) {                                 // you type the address, pick it, confirm, and watch the taxi being found
    const live = () => run === S.run, ADDR = 'Via Padova 20';
    const map = `<svg class="pmap" viewBox="0 0 320 96" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="320" height="96" fill="#dfe8e2"/><g stroke="#fff" stroke-width="9" fill="none"><path d="M-10 30H330M-10 72H330M70 -10V110M170 -10V110M260 -10V110"/></g><path id="pRoute" class="dash" d="M70 72H170V30H260" fill="none" stroke="#1e6b4f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="70" cy="72" r="9" fill="#1e6b4f"/><circle cx="70" cy="72" r="3.5" fill="#fff"/><g id="pTo" opacity="0"><rect x="251" y="21" width="18" height="18" rx="5" fill="#c9603a"/><rect x="257" y="27" width="6" height="6" rx="1.5" fill="#fff"/></g><g id="pCab" opacity="0" style="transform:translate(300px,8px);transition:transform 2s ease-in-out"><rect x="-11" y="-7" width="22" height="14" rx="4" fill="#fff" stroke="#13241b" stroke-width="1.6"/><rect x="-5" y="-10.5" width="10" height="4" rx="1.5" fill="#c99a2e"/></g></svg>`;
    booking(true);
    $('#panel').innerHTML = `<div class="phone"><div class="pbar"><span>9:04</span><span>Taxi</span></div>${map}<div class="pbody"><div class="field"><i></i><div><small>Partenza${enT('Pick-up')}</small>Stazione Centrale</div></div>
      <label class="field to"><i></i><div><small>Dove vai?${enT('Where to?')}</small><input id="dest" autocomplete="off" placeholder="via Padova 20" ${S.mode === 'demo' ? 'readonly' : ''}></div></label>
      <button type="button" class="sug" id="sug" hidden><b>${ADDR}</b><span>Milano · 2,4 km</span></button>
      <button class="btn primary" id="confirm" type="button" disabled>Conferma il taxi</button></div></div>`;
    const dest = $('#dest'), sug = $('#sug');
    dest.oninput = () => { sug.hidden = dest.value.trim().length < 2; };
    sug.onclick = () => { dest.value = ADDR + ', Milano'; sug.hidden = true; $('#pTo').setAttribute('opacity', 1); $('#pRoute').classList.add('on'); $('#confirm').disabled = false; };
    A.P.hold = 'type';
    if (S.mode === 'demo') { await wait(700); for (const ch of ADDR) { if (!live()) return; dest.value += ch; dest.oninput(); await wait(120); } }
    await tap('#sug', 900); if (!live()) return; A.P.hold = 'phone'; await tap('#confirm', 1300); if (!live()) return;
    A.P.mood = 'think'; A.P.hold = 'phone';
    $('#panel .pbody').innerHTML = `<div class="driver"><div class="spin"></div><div><b>Cerchiamo un taxi vicino a te…</b>${enT('Looking for a taxi near you', 'span')}</div></div>`;
    $('#pCab').setAttribute('opacity', 1); await wait(60); $('#pCab').style.transform = 'translate(70px,60px)';
    await wait(2300); if (!live()) return; A.P.mood = 'smile';
    $('#panel .pbody').innerHTML = `<span class="over">Taxi trovato${enT('Taxi found')}</span>
      <div class="driver"><span class="face">${portrait(lookOf('D'))}</span><div><b>${NPC().name} · Lima 24</b><span>Arriva tra 2 minuti${enT('Arriving in 2 minutes')}</span><span class="plate">Toyota bianca · GH 482 KT</span></div></div>
      <button class="btn primary" id="board" type="button">Va bene, lo aspetto qui</button>`;
    await tap('#board', 3000);
  }
  const RX_COST = /quant[' ]?[eè]\b|quanto (cost|viene|verr|pago|le devo)|prezzo|tariffa/, RX_CARD = /(posso|si pu[oò]|accett|prend).*(cart|bancomat|pos\b|telefono)|(cart|bancomat).*\?/, RX_TIME = /quanto (tempo|ci vuol|ci vorr|ci mett|manca)|quanti minuti|(fra|tra) quanto/;
  const EPS = {
    taxi: {
      n: 1, series: 'Il tuo primo giorno a Milano', title: 'L’arrivo', stop: 'In taxi', icon: 'car', from: 'Centrale', to: 'Via Padova', end: ARR,
      desc: 'You step off the train at Milano Centrale with a suitcase and an address. Book a taxi and chat with a driver who knows the city by heart.',
      npc: { m: { name: 'Gianni', look: 'gianni' }, f: { name: 'Paola', look: 'paola' } },
      role: 'a chatty Milanese taxi driver who is proud of Milan and likes giving tips', me: 'a passenger who has just arrived in Milan',
      scene: (i) => (i <= 1 ? 'C' : i < ARR ? 'B' : 'A'),
      place: (i) => (i <= 1 ? 'Stazione Centrale · ore 9:05' : i === 3 ? 'Via Vitruvio · traffico' : i <= 5 ? 'Via Vitruvio' : i === 6 ? 'Corso Buenos Aires' : i < ARR ? 'Piazzale Loreto' : 'Via Padova 20 · ore 9:24'),
      gest: { s1: 'welcome', s2: 'open', s3: 'open', s4: 'pinch', s7: 'point', s8: 'drink', s10: 'point', s11: 'pos', s12: 'receipt', s13: 'wave', r_time: 'watch', r_cost: 'meter', r_unclear: 'ear', k7: 'money', k8: 'drink' },
      mood: { s1: ['smile', 'smile'], s2: ['smile', 'smile'], s4: ['worry', 'worry'], s5: ['smile', 'smile'], s6: ['smile', 'smile'], s7: ['proud', 'surprise'], s8: ['smile', 'think'], s9: ['neutral', 'smile'], s10: ['smile', 'surprise'], s13: ['smile', 'smile'], k5: ['smile', 'smile'], k6: ['surprise', 'smile'], k7: ['laugh', 'laugh'], k8: ['proud', 'smile'], k9: ['surprise', 'smile'], r_hurry: ['smile', 'worry'], r_origin: ['proud', 'smile'], r_unclear: ['think', 'neutral'], r_repeat: ['laugh', 'smile'] },
      camFor: { s2: [120, 169, 1.3] },
      beats: {                                                       // he reaches, takes it, lifts it, and only then complains about the weight
        s2: [['', () => { if (!S.caseDone) { act('D', 'reach'); caseTo(100, 246); } }], ['mamma', () => { if (!S.caseDone) { act('D', 'lift'); A.D.hold = 'lift'; A.D.mood = 'strain'; A.P.mood = 'laugh'; caseTo(104, 210); } }], ['pesante|mattoni', () => { if (!S.caseDone) caseTo(104, 230); }]],
        s7: [['', () => { A.P.over = -0.9; }]],
      },
      before: { s11: () => { A.D.hold = 'pos'; }, s12: () => { A.D.hold = 'receipt'; }, s13: () => { A.D.hold = ''; } },
      after: { s7: () => { A.P.over = null; }, s4: () => { if (S.scene === 'B') S.steer = performance.now(); } },
      demoExtra: { s4: 'r_time' },
      async afterReply(i) { if (i === 1 && !S.caseDone) { S.caseDone = true; cam([150, 169, 1.3]); A.D.hold = 'lift'; caseTo(240, 236); await wait(1300); CC.top = 0; A.D.hold = ''; A.D.mood = 'smile'; await wait(500); } },   // into the boot
      pg: (i, text) => (i === 0 || i === 12 ? 'wave' : i === PAY ? (/contant|euro|resto/i.test(text) ? 'cash' : 'card') : 'talk'),
      intents: [['stop', /si fermi|fermi qui|scendo|mi lasci qui|accost/, 'asks to stop or get out here'], ['time', RX_TIME, 'asks how long the ride takes'], ['cost', RX_COST, 'asks the price'], ['card', RX_CARD, 'asks whether card payment is possible'], ['hurry', /fretta|in ritardo|veloce|sbrig|ce la facciamo/, 'says they are in a hurry or late'], ['comfort', /caldo|freddo|aria condizionata|finestrino|riscaldamento|musica|radio/, 'asks about heat, cold, window, air conditioning, music'], ['origin', /e lei[, ].*(milan|di dov)|lei [eè] (proprio )?di|lei di dov/, 'asks where the driver is from']],
      skipReask: (i) => i >= ARR,
      async special(c, h) {
        if (c.intent === 'stop') { await h.say('r_stop'); if (h.live()) await h.to(Math.max(S.stage, ARR)); return true; }
        if (c.intent === 'card' && S.stage >= PAY) { await h.next(false); return true; }
        if (c.intent === 'cost' && S.stage >= PAY) { await h.to(PAY); return true; }
        return false;
      },
      reset(skip) {
        Object.assign(CC, { x: 12, y: 262, tx: 12, ty: 262, s: 1, op: skip ? 0 : 1, top: skip ? 0 : 1 }); S.caseDone = !!skip;
        $('#scC .slot[data-who=P]').setAttribute('transform', skip ? 'translate(86 150)' : 'translate(200 180) scale(.6)'); $('#taxiC').classList.toggle('away', !skip); $('#pD').style.opacity = skip ? 1 : 0;
      },
      async intro(run) {
        const live = () => run === S.run;
        CC.x = CC.tx = 200 - 74 * 0.6; CC.y = CC.ty = 180 + 112 * 0.6; CC.s = 0.6;
        await titleCard(1, 'L’arrivo', 'Milano Centrale · ore 9:02', run); if (!live()) return;
        A.P.mood = 'smile';
        narr('Dopo un lungo viaggio, eccoti a Milano. Hai una valigia, un indirizzo e una vita nuova da cominciare.', 'After a long journey, here you are in Milan. You have a suitcase, an address and a new life to begin.');
        await walk('#scC .slot[data-who=P]', [200, 180, 0.6], [86, 150, 1], 3400, true); if (!live()) return;
        A.P.mood = 'surprise'; A.P.over = -0.9; await wait(1000); A.P.over = 0.9; await wait(1000); A.P.over = null; A.P.mood = 'smile'; if (!live()) return;   // you look around
        narr('La tua nuova casa è in via Padova 20. Con questa valigia, meglio prendere un taxi.', 'Your new home is at Via Padova 20. With this suitcase, a taxi is the best idea.');
        await wait(3000); if (!live()) return;
        narr('Prendi il telefono, apri l’app dei taxi e scrivi l’indirizzo.', 'You take out your phone, open the taxi app and type the address.');
        A.P.hold = 'phone'; cam('P'); await phoneBooking(run); if (!live()) return;
        A.P.hold = ''; cam(null); $('#panel').innerHTML = ''; booking(false);
        narr('Due minuti dopo…', 'Two minutes later…'); await wait(1500); if (!live()) return;
        $('#taxiC').classList.remove('away'); narr('Un taxi bianco si ferma davanti a te: Lima 24. È il tuo.', 'A white taxi pulls up in front of you: Lima 24. It’s yours.');
        await wait(2700); if (!live()) return;
        $('#pD').style.opacity = 1; await wait(900);
      },
    },
    bar: {
      n: 2, series: 'Il tuo primo giorno a Milano', title: 'Il primo caffè', stop: 'Al bar', icon: 'cup', from: 'Entri', to: 'Scontrino',
      desc: 'The suitcase is home. Downstairs there is a bar, and it is time for your first Italian breakfast, standing at the counter like everyone else.',
      npc: { m: { name: 'Enzo', look: 'enzo' }, f: { name: 'Marta', look: 'marta' } },
      role: 'a friendly, quick barista in a neighbourhood bar in Milan', me: 'a customer who moved to the neighbourhood today',
      scene: () => 'Bar', place: (i) => (i < 7 ? 'Bar Padova · ore 11:00' : 'Bar Padova · alla cassa'),
      gest: { b1: 'open', b4: 'serve', b6: 'open', b8: 'pos', b9: 'receipt', kb6: 'chest', r_toilet: 'pointR', r_unclear: 'ear' },
      mood: { b1: ['smile', 'smile'], b2: ['neutral', 'think'], b3: ['neutral', 'think'], b4: ['proud', 'smile'], b5: ['think', 'smile'], kb5: ['laugh', 'laugh'], b6: ['smile', 'smile'], kb6: ['proud', 'laugh'], b9: ['smile', 'smile'], r_repeat: ['laugh', 'smile'], r_unclear: ['think', 'neutral'] },
      camFor: {},
      beats: { b4: [['', () => { showEl('#cupBar', true); }], ['brioche', () => { showEl('#brBar', true); A.P.mood = 'surprise'; }]] },
      before: {
        async b4(run) {                                              // first the coffee is made, then it is served
          cam(null); narr('La macchina del caffè sbuffa: il cappuccino è quasi pronto.', 'The coffee machine hisses: your cappuccino is almost ready.');
          A.D.hold = 'machine'; A.D.over = 0.9; $('#steam').classList.add('on'); await wait(2400); $('#steam').classList.remove('on'); A.D.hold = ''; A.D.over = null;
        },
        b8: () => { A.D.hold = 'pos'; }, b9: () => { A.D.hold = 'receipt'; },
      },
      after: { b9: () => { A.D.hold = ''; } },
      demoExtra: { b7: 'r_cost' },
      async afterReply(i) { if (i === 3) { cam('P'); showEl('#cupBar', false); A.P.hold = 'sip'; A.P.mood = 'smile'; await wait(1900); A.P.hold = ''; showEl('#cupBar', true); } },   // the first sip
      pg: (i, text) => (i === 7 ? (/contant|euro|resto/i.test(text) ? 'cash' : 'card') : i === 8 ? 'wave' : 'talk'),
      intents: [['cost', RX_COST, 'asks the price'], ['card', RX_CARD, 'asks whether card payment is possible'], ['toilet', /bagno|toilette|servizi/, 'asks where the toilet is'], ['wifi', /wi-?fi|password|internet/, 'asks about wifi']],
      skipReask: (i) => i >= 7,
      async special(c, h) {
        if (c.intent === 'card' && S.stage >= 7) { await h.next(false); return true; }
        if (c.intent === 'cost' && S.stage >= 7) { await h.to(7); return true; }
        return false;
      },
      reset(skip) { showEl('#cupBar', false); showEl('#brBar', false); $('#steam').classList.remove('on'); $('#pD').style.opacity = 1; $('#scBar .slot[data-who=P]').setAttribute('transform', skip ? 'translate(92 150)' : 'translate(-50 150)'); },
      async intro(run) {
        const live = () => run === S.run;
        await titleCard(2, 'Il primo caffè', 'Sotto casa, in via Padova · ore 11:00', run); if (!live()) return;
        A.P.mood = 'smile'; A.D.mood = 'smile';
        narr('La valigia è in casa. Sotto casa c’è un bar: è il momento del tuo primo caffè italiano.', 'The suitcase is home. Downstairs there is a bar: time for your first Italian coffee.');
        await walk('#scBar .slot[data-who=P]', [-50, 150, 1], [92, 150, 1], 2600); await wait(1200); if (!live()) return;
        A.P.mood = 'think'; A.P.over = -0.9;
        narr('A Milano la colazione si fa in piedi, al banco. Guardi i prezzi e ti avvicini.', 'In Milan breakfast is eaten standing at the counter. You check the prices and step up.');
        await wait(3000); A.P.over = null; A.P.mood = 'smile';
      },
      async outro(run) { cam(null); A.P.mood = 'smile'; narr('Primo caffè italiano: fatto. E hai già un bar di fiducia.', 'First Italian coffee: done. And you already have a regular bar.'); await wait(3200); },
    },
    metro: {
      n: 3, series: 'Il tuo primo giorno a Milano', title: 'Verso il Duomo', stop: 'In metro', icon: 'metro', from: 'Loreto', to: 'Binario',
      desc: 'You want to see the Duomo. At Loreto station the machines and turnstiles are a mystery, until a station assistant steps in.',
      npc: { m: { name: 'Luca', look: 'luca' }, f: { name: 'Chiara', look: 'chiara' } },
      role: 'a helpful station assistant in the Milan metro', me: 'a newcomer taking the Milan metro for the first time',
      scene: () => 'M1', place: () => 'Metro Loreto · ore 12:30',
      gest: { m1: 'open', m3: 'open', m4: 'calm', m5: 'open', m7: 'pointDown', m8: 'wave', km6: 'open', r_unclear: 'ear' },
      mood: { m1: ['smile', 'worry'], m2: ['neutral', 'think'], m3: ['smile', 'surprise'], km3: ['smile', 'smile'], m4: ['think', 'surprise'], m5: ['neutral', 'think'], m6: ['smile', 'smile'], km6: ['laugh', 'laugh'], m7: ['neutral', 'smile'], m8: ['smile', 'smile'], r_repeat: ['smile', 'smile'], r_unclear: ['think', 'neutral'] },
      camFor: {},
      beats: {                                                       // each thing is pointed at when it is named
        m3: [['tornello', () => { hl('#hlReader'); act('D', 'pointR'); }], ['macchinetta', () => { hl('#hlMach'); act('D', 'point'); A.P.over = -0.9; }]],
        m5: [['linea rossa', () => { hl('#hlSign'); act('D', 'point'); A.P.over = -0.9; }]],
        m7: [['treno', () => { hl('#hlBoard'); act('D', 'pointR'); }]],
      },
      before: {}, after: { m3: () => { A.P.over = null; }, m5: () => { A.P.over = null; } },
      demoExtra: { m5: 'r_stops' },
      async afterReply(i) { if (i === 1) { A.P.hold = 'card'; await wait(900); A.P.hold = ''; } },
      pg: (i, text) => (i === 7 ? 'wave' : 'talk'),
      intents: [['stops', /quante fermate/, 'asks how many stops'], ['change', /cambi/, 'asks whether they must change line'], ['time', RX_TIME, 'asks how long it takes'], ['cost', RX_COST, 'asks the price'], ['card', RX_CARD, 'asks whether a card or phone can be used']],
      reset(skip) { $('#train').classList.add('away'); $('#reader').setAttribute('fill', '#e9d94a'); $('#pD').style.opacity = 1; $('#scM1 .slot[data-who=P]').setAttribute('transform', skip ? 'translate(120 150)' : 'translate(-50 150)'); },
      async intro(run) {
        const live = () => run === S.run;
        await titleCard(3, 'Verso il Duomo', 'Stazione Loreto · ore 12:30', run); if (!live()) return;
        A.P.mood = 'smile';
        narr('Hai voglia di vedere il Duomo. La metro più vicina a casa è Loreto.', 'You feel like seeing the Duomo. The nearest metro to home is Loreto.');
        await walk('#scM1 .slot[data-who=P]', [-50, 150, 1], [120, 150, 1], 2600); if (!live()) return;
        A.P.mood = 'worry'; A.P.over = -0.9; await wait(1100); A.P.over = 0.9;
        narr('Macchinette, tornelli, linee… da dove si comincia? Per fortuna qualcuno ti vede.', 'Machines, turnstiles, lines… where do you start? Luckily someone notices you.');
        await wait(3000); A.P.over = null;
      },
      async outro(run) {
        const live = () => run === S.run;
        cam(null); A.D.hold = 'wave'; A.P.mood = 'smile'; narr('Passi la carta sul lettore: il tornello si apre.', 'You tap your card on the reader: the turnstile opens.');
        A.P.hold = 'card'; await walk('#scM1 .slot[data-who=P]', [120, 150, 1], [262, 150, 1], 2000); if (!live()) return;
        $('#reader').setAttribute('fill', '#3fd07a'); hl('#hlReader'); await wait(1100); if (!live()) return;
        A.P.hold = ''; A.D.hold = ''; $('#pD').style.opacity = 0; await setScene('M2'); if (!live()) return;
        narr('Sul binario il tabellone dice: due minuti. Eccola, la metro rossa.', 'On the platform the board says: two minutes. Here it comes, the red line.');
        await wait(900); $('#train').classList.remove('away'); await wait(3400); if (!live()) return;
        narr('Cinque fermate e sei in Duomo. Il tuo primo giorno a Milano continua.', 'Five stops and you’re at the Duomo. Your first day in Milan goes on.'); await wait(3400);
      },
    },

    spesa: {
      n: 4, series: 'Vita a Milano', title: 'Al banco dei salumi', stop: 'Al supermercato', icon: 'cup', from: '', to: '',
      npc: { m: { name: 'Franco', look: 'franco' }, f: { name: 'Rosa', look: 'rosa' } },
      scene: () => 'Deli', place: () => '',
      gest: { d1: 'wave', d2: 'open', d3: 'open', d4: 'open', d5: 'pinch', d6: 'weigh', d7: 'open', d8: 'giveC', d9: 'open', d10: 'givePkg', kd3: 'chest', r_taste: 'giveP', r_less: 'machine', r_small: 'machine', r_diff: 'open', r_cost: 'pinch', r_unclear: 'ear' },
      mood: { d1: ['smile', 'surprise'], d2: ['smile', 'smile'], d3: ['neutral', 'think'], d4: ['smile', 'think'], d5: ['neutral', 'smile'], d6: ['laugh', 'surprise'], d7: ['smile', 'smile'], d8: ['proud', 'think'], d9: ['smile', 'smile'], d10: ['smile', 'smile'], kd3: ['proud', 'smile'], r_less: ['laugh', 'smile'], r_diff: ['proud', 'think'], r_taste: ['smile', 'smile'], r_repeat: ['laugh', 'smile'], r_unclear: ['think', 'neutral'] },
      camFor: {},
      beats: {
        d1: [['', () => { setNum(47); hl('#hlNum'); }]],
        d6: [['', () => { showEl('#pkgD', true); setScale('0,250'); hl('#hlScale'); }]],
        r_less: [['giusti|precisi', () => setScale('0,200')]],
        d8: [['', () => { showEl('#cheeseD', true); }]],
      },
      before: { d10: () => { A.D.hold = ''; } },
      after: { d10: () => { showEl('#pkgD', false); showEl('#cheeseD', false); A.D.hold = ''; A.P.hold = 'pkg'; } },
      demoExtra: { d4: 'r_cost', d6: 'r_less' },
      async afterReply(i) {
        if (i === 0) A.P.hold = ''; // the ticket goes back in the pocket
        if (i === 4) { cam(null); A.D.hold = 'machine'; A.D.over = 0.9; await wait(2300); A.D.hold = ''; A.D.over = null; } // the slicer
      },
      pg: (i) => (i === 0 ? 'ticket' : i === 9 ? 'wave' : 'talk'),
      intents: [['diff', /differenz|qual [eè] (la )?(differenza|meglio)|quale (mi )?consiglia|che cos[' ]?[eè] il san daniele/, 'asks about the difference between the two hams, or for advice'], ['less', /(un po[' ]? ?)?meno|tolga|togliere|pi[uù] piccol|troppo/, 'asks for less ham, or a smaller piece'], ['taste', /assaggi/, 'asks to taste'], ['cost', RX_COST, 'asks the price'], ['card', RX_CARD, 'asks whether they can pay by card']],
      skipReask: (i) => !/\?\s*$/.test(L().main[i].it),
      async special(c, h) {
        if (c.intent !== 'less') return false;
        if (S.stage === 5) { await h.say('r_less'); if (h.live()) await h.next(false); return true; }
        if (S.stage === 7) { await h.say('r_small'); if (h.live()) await h.next(false); return true; }
        await h.next(true); return true; // "meno" said elsewhere is just an answer
      },
      reset(skip) { showEl('#pkgD', false); showEl('#cheeseD', false); setNum(skip ? 47 : 46); setScale('0,000'); $('#pD').style.opacity = 1; $('#scDeli .slot[data-who=P]').setAttribute('transform', skip ? 'translate(92 150)' : 'translate(-50 150)'); },
      async intro(run) {
        const live = () => run === S.run;
        await titleCard(4, 'Al banco dei salumi', 'Il supermercato sotto casa · ore 18:30', run); if (!live()) return;
        A.P.mood = 'smile'; A.D.mood = 'neutral';
        narr('Il giorno dopo. Al supermercato, al banco dei salumi, si prende il numero e si aspetta il proprio turno.', 'The next day. At the supermarket deli counter, you take a number and wait your turn.');
        await walk('#scDeli .slot[data-who=P]', [-50, 150, 1], [92, 150, 1], 2600); if (!live()) return;
        A.P.hold = 'ticket'; A.P.over = 0.9; await wait(1400); if (!live()) return;
        narr('Sul tuo biglietto c’è il quarantasette. Tocca quasi a te.', 'Your ticket says forty-seven. It’s almost your turn.');
        await wait(2800); A.P.over = null;
      },
      async outro() { cam(null); A.P.mood = 'smile'; A.P.hold = 'pkg'; narr('Prosciutto e parmigiano nel cestino. Manca solo la cassa: la tua prima spesa italiana è quasi fatta.', 'Ham and Parmesan in the basket. Only the checkout is left: your first Italian shop is almost done.'); await wait(3400); },
    },
    comune: {
      n: 5, series: 'Vita a Milano', title: 'La residenza', stop: 'In Comune', icon: 'car', from: '', to: '',
      npc: { m: { name: 'Roberto', look: 'roberto' }, f: { name: 'Lucia', look: 'lucia' } },
      scene: () => 'Com', place: () => '',
      gest: { c1: 'welcome', c2: 'open', c3: 'open', c4: 'open', c5: 'open', c6: 'pointDown', c7: 'keyboard', c8: 'pinch', c9: 'open', c10: 'receipt', kc2: 'chest', r_home: 'calm', r_appt: 'open', r_docs: 'open', r_unclear: 'ear' },
      mood: { c1: ['smile', 'smile'], c2: ['neutral', 'think'], c3: ['neutral', 'smile'], c4: ['neutral', 'neutral'], c5: ['neutral', 'smile'], c6: ['smile', 'smile'], c7: ['smile', 'surprise'], c8: ['think', 'think'], c9: ['smile', 'smile'], c10: ['smile', 'smile'], kc2: ['smile', 'smile'], r_home: ['smile', 'worry'], r_repeat: ['smile', 'smile'], r_unclear: ['think', 'neutral'] },
      camFor: {},
      beats: {
        c1: [['', () => { setDesk('C 027 → 4'); hl('#hlCnum'); }]],
        c10: [['', () => { act('D', 'stamp'); }], ['ricevuta', () => { A.D.hold = 'receipt'; }]],
      },
      before: { c7: () => { A.D.hold = 'keyboard'; } },
      after: { c7: () => { A.D.hold = ''; }, c10: () => { A.D.hold = ''; showEl('#docsC', false); showEl('#formC', false); A.P.hold = 'paper'; } },
      demoExtra: { c8: 'r_home' },
      async afterReply(i) {
        if (i === 2) { A.P.hold = 'giveDoc'; await wait(1300); A.P.hold = ''; showEl('#docsC', true); }
        if (i === 4) { A.P.hold = 'givePaper'; await wait(1100); A.P.hold = ''; }
        if (i === 5) { showEl('#formC', true); A.P.hold = 'write'; await wait(1700); A.P.hold = ''; }
      },
      pg: (i) => (i === 9 ? 'wave' : 'talk'),
      intents: [['home', /a casa|in casa|se non ci sono|quando (vengono|passano)|devo (esserci|essere)/, 'asks whether they must be at home for the police check'], ['appt', /appuntamento|prenot/, 'asks how to book an appointment'], ['docs', /(che|quali) documenti|cosa (serve|devo portare)|che cosa serve/, 'asks which documents are needed'], ['cost', RX_COST, 'asks the price'], ['time', RX_TIME, 'asks how long it takes']],
      skipReask: (i) => !/\?\s*$/.test(L().main[i].it),
      reset(skip) { setDesk(skip ? 'C 027 → 4' : 'C 026 → 3'); showEl('#docsC', false); showEl('#formC', false); $('#pD').style.opacity = 1; $('#scCom .slot[data-who=P]').setAttribute('transform', skip ? 'translate(96 150)' : 'translate(-50 150)'); },
      async intro(run) {
        const live = () => run === S.run;
        await titleCard(5, 'La residenza', 'Anagrafe di Milano · ore 9:30', run); if (!live()) return;
        A.P.mood = 'smile'; A.D.mood = 'neutral';
        narr('Una settimana dopo. Hai una casa e un lavoro: ora devi dichiarare la residenza, all’anagrafe del Comune.', 'A week later. You have a home and a job: now you have to declare your residence at the town hall’s registry office.');
        await walk('#scCom .slot[data-who=P]', [-50, 150, 1], [96, 150, 1], 2600); if (!live()) return;
        A.P.hold = 'ticket'; A.P.over = -0.9; await wait(1300); if (!live()) return;
        narr('Il tuo numero è C ventisette. Sul tabellone c’è ancora il ventisei…', 'Your number is C twenty-seven. The board still shows twenty-six…');
        await wait(2800); A.P.over = null; A.P.hold = '';
      },
      async outro() { cam(null); A.P.mood = 'smile'; narr('Fatto! Stasera il tuo nome va sul citofono di via Padova.', 'Done! Tonight your name goes on the intercom in Via Padova.'); await wait(3200); },
    },
    medico: {
      n: 6, series: 'Vita a Milano', title: 'Febbre e mal di gola', stop: 'Dal medico', icon: 'car', from: '', to: '',
      npc: { m: { name: 'Dottor Bassi', look: 'bassi' }, f: { name: 'Dottoressa Conti', look: 'conti' } },
      scene: () => 'Med', place: () => '',
      gest: { h1: 'welcome', h2: 'open', h3: 'open', h4: 'pinch', h5: 'open', h6: 'calm', h7: 'keyboard', h8: 'pinch', h9: 'open', h10: 'keyboard', h11: 'wave', kh2: 'calm', r_worse: 'calm', r_unclear: 'ear' },
      mood: { h1: ['smile', 'worry'], h2: ['worry', 'worry'], h3: ['think', 'worry'], h4: ['think', 'neutral'], h5: ['neutral', 'neutral'], h6: ['smile', 'smile'], h7: ['smile', 'smile'], h8: ['neutral', 'think'], h9: ['neutral', 'neutral'], h10: ['smile', 'smile'], h11: ['smile', 'smile'], kh2: ['worry', 'neutral'], r_work: ['think', 'worry'], r_repeat: ['smile', 'smile'], r_unclear: ['think', 'neutral'] },
      camFor: {},
      beats: {},
      before: {
        async h6(run) { // the visit
          cam(null); narr('Ti visita: la gola, le orecchie, il respiro.', 'You’re examined: your throat, your ears, your breathing.');
          A.D.hold = 'steth'; A.P.mood = 'neutral'; await wait(2600); A.D.hold = ''; if (run !== S.run) return;
        },
      },
      after: {},
      demoExtra: { h7: 'r_pharm' },
      async afterReply(i) { if (i === 6) { A.P.hold = 'phone'; await wait(1400); A.P.hold = ''; } }, // the prescription arrives on the phone
      pg: (i) => (i === 10 ? 'wave' : 'talk'),
      intents: [['pharm', /farmacia|cosa porto/, 'asks what to take to the pharmacy'], ['paper', /(ricetta|foglio) (di )?carta|di carta/, 'asks whether a paper prescription is needed'], ['days', /quanti giorni|per quanto tempo|fino a quando/, 'asks for how many days'], ['worse', /sale ancora|aumenta|peggior|non passa/, 'asks what to do if it gets worse'], ['protocol', /protocollo|me lo (manda|scrive|d[aà])/, 'asks for the protocol number'], ['work', /posso (lavorare|andare)|devo andare al lavoro|lavorare da casa/, 'asks whether they can work'], ['cost', RX_COST, 'asks the price']],
      skipReask: (i) => !/\?\s*$/.test(L().main[i].it),
      reset() { $('#pD').style.opacity = 1; A.D.hold = ''; $('#scMed .slot[data-who=P]').setAttribute('transform', 'translate(120 150)'); },
      async intro(run) {
        const live = () => run === S.run;
        $('#scMed .slot[data-who=P]').setAttribute('transform', 'translate(-50 150)');
        await titleCard(6, 'Febbre e mal di gola', 'Lo studio del medico · ore 10:00', run); if (!live()) return;
        A.P.mood = 'worry'; A.D.mood = 'smile';
        narr('Da due giorni hai la febbre. Hai chiamato il tuo medico di base: l’appuntamento è alle dieci.', 'You’ve had a fever for two days. You called your family doctor: the appointment is at ten.');
        await walk('#scMed .slot[data-who=P]', [-50, 150, 1], [120, 150, 1], 3400); if (!live()) return;
        await wait(1200);
      },
      async outro() { cam(null); A.P.mood = 'smile'; A.P.hold = 'phone'; narr('La ricetta è già sul telefono. Ora in farmacia, e poi a letto.', 'The prescription is already on your phone. Now to the pharmacy, then to bed.'); await wait(3400); A.P.hold = ''; },
    },
    casa: {
      n: 7, series: 'Vita a Milano', title: 'Un bilocale da vedere', stop: 'La casa', icon: 'car', from: '', to: '',
      npc: { m: { name: 'Matteo', look: 'matteo' }, f: { name: 'Silvia', look: 'silvia' } },
      scene: () => 'Casa', place: () => '',
      gest: { a1: 'welcome', a2: 'open', a3: 'open', a4: 'open', a5: 'open', a6: 'pointR', a7: 'open', a8: 'pinch', a9: 'point', a10: 'open', a11: 'keys', ka7: 'chest', r_balcony: 'point', r_contract: 'open', r_shops: 'point', r_pets: 'calm', r_unclear: 'ear' },
      mood: { a1: ['smile', 'smile'], a2: ['proud', 'surprise'], a3: ['proud', 'smile'], a4: ['neutral', 'think'], a5: ['neutral', 'think'], a6: ['proud', 'smile'], a7: ['neutral', 'neutral'], a8: ['neutral', 'think'], a9: ['smile', 'smile'], a10: ['smile', 'think'], a11: ['smile', 'smile'], ka7: ['smile', 'smile'], r_pets: ['smile', 'smile'], r_repeat: ['smile', 'smile'], r_unclear: ['think', 'neutral'] },
      camFor: {},
      beats: { // each part of the flat is shown when it is named
        a2: [['cucina|cottura', () => { hl('#hlKitchen'); act('D', 'pointR'); }], ['camera', () => { hl('#hlDoor'); act('D', 'point'); A.P.over = 0.9; }]],
        a5: [['riscaldamento', () => { hl('#hlRad'); act('D', 'point'); A.P.over = -0.9; }]],
        a6: [['lavatrice|cucina', () => hl('#hlKitchen')]],
        a9: [['metro', () => { hl('#hlWin'); A.P.over = -0.9; }]],
      },
      before: {},
      after: { a2: () => { A.P.over = null; }, a5: () => { A.P.over = null; }, a9: () => { A.P.over = null; } },
      demoExtra: { a2: 'r_balcony', a6: 'r_pets', a8: 'r_contract' },
      afterReply: null,
      pg: (i) => (i === 0 || i === 10 ? 'wave' : 'talk'),
      intents: [['balcony', /balcon|terrazz/, 'asks about a balcony or terrace'], ['size', /metri quadr|quanto (è )?grande|quanti metri/, 'asks how big the flat is'], ['pets', /gatto|cane|animal/, 'asks whether pets are allowed'], ['contract', /cosa vuol dire|cosa significa|che cosa significa|quattro pi[uù] quattro|4 ?\+ ?4/, 'asks what the contract type means'], ['shops', /supermercat|negozi|spesa/, 'asks about shops nearby'], ['cost', RX_COST, 'asks the price'], ['fee', /agenzia|provvigione/, 'asks about the agency fee'], ['when', /quando (è|e) liber|disponibil|quando posso entrare/, 'asks when the flat is free']],
      skipReask: (i) => !/\?\s*$/.test(L().main[i].it),
      async special(c, h) { // a question the next line answers anyway
        if (c.intent === 'size' && S.stage === 1) { await h.next(false); return true; }
        if (c.intent === 'cost' && S.stage === 2) { await h.next(false); return true; }
        return false;
      },
      reset(skip) { $('#pD').style.opacity = 1; $('#scCasa .slot[data-who=P]').setAttribute('transform', skip ? 'translate(120 150)' : 'translate(-50 150)'); },
      async intro(run) {
        const live = () => run === S.run;
        await titleCard(7, 'Un bilocale da vedere', 'Zona Città Studi · ore 18:00', run); if (!live()) return;
        A.P.mood = 'smile'; A.D.mood = 'smile';
        narr('Un mese dopo. La stanza in via Padova è piccola: oggi visiti un bilocale vicino alla metro.', 'A month later. The room in Via Padova is small: today you’re viewing a two-room flat near the metro.');
        await walk('#scCasa .slot[data-who=P]', [-50, 150, 1], [120, 150, 1], 2800); if (!live()) return;
        A.P.mood = 'surprise'; A.P.over = -0.9; await wait(1200); A.P.over = 0.9; await wait(1000); A.P.over = null; A.P.mood = 'smile';
      },
      async outro() { cam(null); A.P.mood = 'smile'; narr('Domani deciderai. Il tuo primo mese a Milano finisce così: un caffè, una residenza, e forse una casa nuova.', 'You’ll decide tomorrow. Your first month in Milan ends like this: a coffee, a residence, and maybe a new home.'); await wait(3800); },
    },
  };
  const ORDER = ['taxi', 'bar', 'metro', 'spesa', 'comune', 'medico', 'casa'];

  /* ---------- the lines ---------- */
  function addRow(who, it) { S.log.push({ who, it }); } // what was said, for the marks at the end
  function lineOf(id) { const m = L().main.find((x) => x.id === id); if (m) return m; const r = L().react[id]; return { it: r[0], en: r[1], g: r[2] }; }
  async function npcSay(id, rate, again) {
    const ln = lineOf(id), run = S.run, ep = E(), pre = ep.before[id], post = ep.after[id], md = ep.mood[id] || ['neutral', 'neutral'];
    hl(null); if (pre) { await pre(run); if (run !== S.run) return; }
    if (!again) addRow('D', ln.it);
    A.D.mood = md[0]; A.P.mood = md[1]; S.lastNpc = id;
    const low = ln.it.toLowerCase(), beats = (ep.beats[id] || []).map(([w, go]) => ({ f: w ? Math.max(0, low.search(new RegExp(w))) / low.length : 0, go })).sort((a, b) => a.f - b.f);
    await speak('D', ln.it, ln.en, ep.gest[id] || ln.g || 'open', () => playClip(drvG(), id, rate, ln.it), `${S.ep}/${S.lvl}/${drvG()}/${id}`, beats, ep.camFor[id]);
    if (run === S.run && post) await post(run);
  }
  async function npcFree(text) { addRow('D', text); A.D.mood = 'smile'; S.lastNpc = ''; await speak('D', text, '', 'open', () => speakFree(text)); }

  async function startRide(skipIntro) {
    Object.assign(S, { stage: 0, log: [], reasked: {}, replied: {}, unclear: 0, busy: false, paused: false, scene: '', walk: null, intro: false, steer: 0, input: 'chips', heard: '' });
    const run = ++S.run, ep = E();
    $('.vf').classList.toggle('demo', S.mode === 'demo'); booking(false);
    $('#panel').innerHTML = ''; $('#title').classList.remove('on'); hl(null);
    people(); setCap('D', '', ''); ep.reset(!!skipIntro);
    await stageView(true);
    if (!skipIntro) { S.intro = true; await ep.intro(run); if (run !== S.run) return; S.intro = false; }
    $('#panel').innerHTML = ''; drawComposer();
    if (S.mode === 'demo') runDemo(run); else runLiveOpen(run);
  }
  async function endScene(run, fromLive) { const ep = E(); S.busy = true; if (S.mode !== 'demo') drawComposer(); if (ep.outro) { await ep.outro(run); if (run !== S.run) return; } finish('end'); }

  /* ---------- demo ---------- */
  async function runDemo(run) {
    const ok = async () => { while (S.paused && run === S.run) await wait(150); return run === S.run; }, ep = E();
    await wait(600);
    for (const m of L().main) {
      if (!(await ok())) return;
      S.stage = L().main.indexOf(m); await stageView(); if (!(await ok())) return;
      await npcSay(m.id); if (!(await ok())) return; await wait(300);
      const [it, en] = L().pdemo[m.id]; addRow('P', it);
      await speak('P', it, en, ep.pg(S.stage, it), () => playClip(S.g, 'p_' + m.id, 1, it), `${S.ep}/${S.lvl}/${S.g}/p_${m.id}`); if (!(await ok())) return; await wait(300);
      if (ep.afterReply) { await ep.afterReply(S.stage, run); if (!(await ok())) return; }
      const extra = ep.demoExtra[m.id] || m.ack;
      if (extra) { await npcSay(extra); if (!(await ok())) return; await wait(250); }
    }
    await wait(700); if (run === S.run) endScene(run, false);
  }

  /* ---------- live ---------- */
  async function runLiveOpen(run) { S.busy = true; drawComposer(); await wait(500); if (run !== S.run) return; await npcSay(L().main[0].id); if (run !== S.run) return; S.busy = false; drawComposer(); }
  function localClassify(text) {
    const t = text.toLowerCase().trim();
    if (!t || t.length < 2) return { intent: 'unclear' };
    if (/^(grazie|grazie mille|molte grazie)[.! ]*$/.test(t)) return { intent: 'thanks', answered: true };
    if (/ripet|non ho capito|non capisco|pi[uù] piano|lentamente|^come[?! ]*$|^scusi[?! ]*$/.test(t)) return { intent: 'repeat' };
    const parts = t.split(/[.!?:]+/).filter((x) => x.trim().length > 2);
    for (const [intent, rx] of E().intents) if (rx.test(t)) return { intent, answered: parts.length > 1 };
    return { intent: 'answer', answered: true };
  }
  // A question the scene does not expect ("C'è un parcheggio qui vicino?") is the only time the AI is asked.
  const ASKS = /\?|^(e )?(come|dove|quando|quanto|quanti|quante|perch[eé]|che cosa|cosa|chi|quale|quali|posso|si pu[oò]|c'?[eè]|ci sono|lei|mi sa|sa )\b/;
  async function classify(npcIt, text) {
    const local = localClassify(text), ep = E(), who = VITA_BY_ID[S.ep] || ep;
    if (!opts.ask || local.intent !== 'answer' || !ASKS.test(text.toLowerCase().trim())) return local;
    const prompt = `You manage an Italian role-play for a learner at CEFR level ${S.lvl}. The other character is ${who.role}, who just said: "${npcIt}". The learner plays ${who.me} and replied: "${text}".
Classify the learner's reply. Return ONLY JSON: {"intent": string, "answered": boolean, "reply": string}
intent is one of:
"answer" (they respond to what was said, no new request), "repeat" (did not understand / asks to repeat or slow down), ${ep.intents.map(([n, , d]) => `"${n}" (${d})`).join(', ')}, "thanks" (only thanks), "unclear" (empty, not Italian at all, or nonsense), "other" (asks or says something else that deserves its own answer).
answered = true if the reply also answers what the other character asked.
reply = "" unless intent is "other": then a short, warm, colloquial answer that character would give, in Italian at level ${S.lvl}, formal Lei, at most 16 words.`;
    try {
      const text2 = await Promise.race([opts.ask(prompt), wait(9000).then(() => { throw new Error('slow'); })]);
      const j = JSON.parse(text2.slice(text2.indexOf('{'), text2.lastIndexOf('}') + 1));
      if (typeof j.intent !== 'string') return local;
      return { intent: j.intent, answered: !!j.answered, reply: typeof j.reply === 'string' ? j.reply.slice(0, 180) : '' };
    } catch { return local; }
  }
  async function onUser(text) {
    text = text.trim(); if (!text || S.busy) return;
    const run = S.run, ep = E(), main = L().main, cur = main[S.stage], live = () => run === S.run;
    S.busy = true; drawComposer(); addRow('P', text);
    const [c] = await Promise.all([classify(cur.it, text), speak('P', text, '', ep.pg(S.stage, text), () => wait(Math.min(2600, 600 + text.length * 40)))]);
    if (!live()) return;
    if (!S.replied[S.stage] && c.intent !== 'repeat' && c.intent !== 'unclear') { S.replied[S.stage] = 1; if (ep.afterReply) { await ep.afterReply(S.stage, run); if (!live()) return; } }
    const last = S.stage >= main.length - 1;
    const to = async (i) => { S.stage = i; S.unclear = 0; await stageView(); if (live()) await npcSay(main[i].id); };
    const next = async (ack) => {
      if (last) return endScene(run, true);
      if (ack && cur.ack) { await npcSay(cur.ack); if (!live()) return; }
      await to(S.stage + 1);
    };
    const again = async (answered) => {
      if (answered || S.reasked[S.stage]) return next(false);
      S.reasked[S.stage] = 1; await wait(250); await npcSay(cur.id);
    };
    if (last) return endScene(run, true);
    if (c.intent === 'unclear') { if (++S.unclear > 1) await next(false); else await npcSay('r_unclear'); }
    else if (c.intent === 'repeat') { await npcSay('r_repeat'); if (live()) await npcSay(cur.id, 0.82); }
    else if (ep.special && (await ep.special(c, { say: npcSay, to, next, live }))) { /* handled by the chapter */ }
    else if (L().react['r_' + c.intent]) { await npcSay('r_' + c.intent); if (live()) await again(c.answered || (ep.skipReask && ep.skipReask(S.stage))); }
    else if (c.intent === 'other' && c.reply) { await npcFree(c.reply); if (live()) await again(c.answered); }
    else await next(true);
    if (!live() || S.busy === 'end') return;
    if (S.alive && S.stage < main.length) { S.busy = false; drawComposer(); }
  }

  /* ---------- your turn: two ideas, the microphone, the keyboard, again ---------- */
  let rec = null;
  function stopListening(send) {
    const r = rec; rec = null;
    if (r) { try { r.stop(); } catch { /* already stopped */ } }
    const said = S.heard.trim(); S.heard = '';
    if (S.input === 'listen') S.input = 'chips';
    if (send && said) onUser(said); else drawComposer();
  }
  function startListening() {
    if (!opts.listen || !opts.listen.supported() || S.busy) return;
    player.pause();
    S.input = 'listen'; S.heard = '';
    rec = opts.listen.create({
      onUpdate: (text) => { S.heard = text; const h = $('#heard'); if (h) h.textContent = text; },
      onEnd: () => { if (rec) stopListening(true); },
    });
    if (!rec) { S.input = 'type'; drawComposer(); return; }
    drawComposer();
    rec.start();
  }
  function replay() {
    if (S.busy) return;
    if (S.lastNpc) { S.busy = true; drawComposer(); npcSay(S.lastNpc, 0.85, true).then(() => { if (S.busy !== 'end') { S.busy = false; drawComposer(); } }); }
  }
  function drawComposer() {
    const el = $('#panel'); if (S.intro || !el) return;
    if (S.mode === 'demo') {
      el.innerHTML = `<div class="duo"><button class="btn second" id="pz" type="button">${S.paused ? ICONS.play + 'Riprendi' : ICONS.pause + 'Pausa'}</button><button class="btn primary" id="tryNow" type="button">Ora parla tu</button></div>`;
      $('#pz').onclick = () => { S.paused = !S.paused; if (S.paused) player.pause(); else player.play().catch(() => {}); drawComposer(); };
      $('#tryNow').onclick = () => { S.run++; player.pause(); S.paused = false; S.mode = 'live'; startRide(true); };
      return;
    }
    const canListen = Boolean(opts.listen && opts.listen.supported());
    const busy = Boolean(S.busy), cur = L().main[S.stage] || { chips: [] };
    let top;
    if (S.input === 'listen') top = `<div class="heard" id="heard">${esc(S.heard)}</div>`;
    else if (S.input === 'type') top = `<form class="type" id="form"><input id="say" autocomplete="off" enterkeyhint="send" placeholder="Scrivi in italiano" aria-label="La tua risposta" ${busy ? 'disabled' : ''}><button class="send" type="submit" aria-label="Invia" ${busy ? 'disabled' : ''}>${ICONS.send}</button></form>`;
    else top = `<div class="chips">${cur.chips.map((c) => `<button type="button" class="chip" ${busy ? 'disabled' : ''}>${esc(c)}</button>`).join('')}</div>`;
    const keys = `<button class="sm${S.input === 'type' ? ' on' : ''}" id="kb" type="button" aria-label="Scrivi" aria-pressed="${S.input === 'type'}" ${S.input === 'listen' ? 'disabled' : ''}>${ICONS.keys}</button>`;
    const mic = canListen ? `<button class="mic${S.input === 'listen' ? ' rec' : ''}" id="mic" type="button" aria-label="${S.input === 'listen' ? 'Invia quello che hai detto' : 'Parla'}" ${busy && S.input !== 'listen' ? 'disabled' : ''}>${S.input === 'listen' ? ICONS.stop : ICONS.mic}</button>` : '';
    const again = `<button class="sm" id="again" type="button" aria-label="Ascolta di nuovo" ${busy || !S.lastNpc || S.input === 'listen' ? 'disabled' : ''}>${ICONS.again}</button>`;
    el.innerHTML = `${top}<div class="ctl">${keys}${mic}${again}</div>`;
    const chips = el.querySelector('.chips');
    if (chips) chips.onclick = (e) => { const b = e.target.closest('button'); if (b && !S.busy) onUser(b.textContent); };
    const form = $('#form');
    if (form) {
      form.onsubmit = (e) => { e.preventDefault(); const v = $('#say').value; if (v.trim()) onUser(v); };
      if (!busy) $('#say').focus({ preventScroll: true });
    }
    $('#kb').onclick = () => { S.input = S.input === 'type' ? 'chips' : 'type'; drawComposer(); };
    if ($('#mic')) $('#mic').onclick = () => (S.input === 'listen' ? stopListening(true) : startListening());
    $('#again').onclick = replay;
  }

  /* ---------- the end: the screen around the film shows the marks ---------- */
  function finish(reason) {
    if (S.busy === 'end' && reason !== 'end') return;
    S.busy = 'end';
    const turns = S.log.filter((x) => x.who === 'P').length;
    opts.onEnd({ reason, mode: S.mode, ep: S.ep, lvl: S.lvl, g: S.g, npc: NPC().name, log: S.log.slice(), turns });
  }

  /* ---------- start ---------- */
  buildSets(); buildMoreSets(); buildLifeSets(); people();
  $('.vf').classList.toggle('en', S.en);
  $('#cap').onclick = () => $('#cap').classList.toggle('open');
  S.raf = requestAnimationFrame(frame);
  prefetch();
  startRide(Boolean(opts.skipIntro));

  return {
    // Leaving the scene (the back arrow): stops everything; in Parla tu, what you said gets its marks.
    end() {
      const turns = S.log.filter((x) => x.who === 'P' && x.it).length;
      const marks = S.mode === 'live' && turns > 0 && S.busy !== 'end';
      S.run++; S.intro = false; S.walk = null; player.pause(); stopListening(false);
      if (opts.stopSpeak) opts.stopSpeak();
      if (marks) finish('quit');
      return marks;
    },
    setEnglish(on) { S.en = on; $('.vf').classList.toggle('en', on); },
    destroy() {
      S.alive = false; S.run++; cancelAnimationFrame(S.raf);
      timers.forEach((t) => window.clearTimeout(t)); timers.clear();
      try { player.pause(); player.removeAttribute('src'); } catch { /* nothing to stop */ }
      if (rec) { try { rec.stop(); } catch { /* already stopped */ } rec = null; }
      if (opts.stopSpeak) opts.stopSpeak();
      root.innerHTML = '';
    },
  };
}
