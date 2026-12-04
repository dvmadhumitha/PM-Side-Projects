/*
 * Press and hold any text to see it in English.
 *
 * Holding a finger (or the mouse button) still on some text for about half a
 * second sweeps a gold highlighter across it, then a small card shows the
 * English. It lives here, once, so every screen gets it: the website, the
 * Android app and the iPhone app alike.
 *
 * - Typing fields are left alone, so holding there still selects text.
 * - Moving the finger more than a few pixels is a scroll, not a hold.
 * - A hold on a button translates it without pressing it.
 * - Very long paragraphs: just the sentence under the finger.
 * - Translations are kept on this device, so the same text again is instant.
 *
 * The English comes from the Allora gatekeeper (allora-ai/worker.js, /translate),
 * which has its own daily limit for translations, separate from the examiner's.
 */
import { AI_ENDPOINT, aiPersonId } from '../app.js';

const HOLD_MS = 450;
const MOVE_PX = 10;
const MAX_CHARS = 600; // the gatekeeper translates up to 600 characters at a time
const SKIP = 'input, textarea, select, [contenteditable="true"], .tr-layer, .tr-tip, .im-intro, .pd-stage';
const CACHE_KEY = 'allora_tr_v1';
const CACHE_SIZE = 300;
const TIP_KEY = 'allora_tr_tip_seen';

let layer = null;
let pop = null; // { card, block }
let press = null; // { id, x, y, timer, block }
let swallowClick = false;

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function ensureLayer() {
  if (!layer || !layer.isConnected) {
    layer = document.createElement('div');
    layer.className = 'tr-layer';
    document.body.append(layer);
  }
  return layer;
}

function tidy(text) {
  return (text || '').replace(/\s+/g, ' ').trim();
}

// The sentence around a point in a long paragraph, as a range over its text.
function sentenceAt(x, y, el) {
  const caret = document.caretRangeFromPoint?.(x, y);
  const node = caret?.startContainer;
  if (!node || node.nodeType !== Node.TEXT_NODE || !el.contains(node)) return null;
  const text = node.textContent;
  const at = caret.startOffset;
  let start = 0;
  let end = text.length;
  for (const m of text.matchAll(/[.!?…]+["»”)]?\s+/g)) {
    const stop = m.index + m[0].length;
    if (stop <= at) start = stop;
    else {
      end = m.index + m[0].trimEnd().length;
      break;
    }
  }
  const sentence = tidy(text.slice(start, end));
  if (!sentence || sentence.length > MAX_CHARS) return null;
  const range = document.createRange();
  range.setStart(node, start);
  range.setEnd(node, end);
  return { text: sentence, range };
}

// What a hold at (x, y) would translate: the smallest block of text there
// (a paragraph, a heading, a button), or one sentence of a long paragraph.
function blockAt(x, y) {
  let el = document.elementFromPoint(x, y);
  if (!el || el.closest(SKIP)) return null;
  // A bold word or a link belongs to its sentence; a photo or an overlay, to the card it sits on.
  while (el && el !== document.body && (['inline', 'contents'].includes(getComputedStyle(el).display) || !tidy(el.innerText))) el = el.parentElement;
  if (!el || el === document.body || el.id === 'root') return null;
  const text = tidy(el.innerText);
  if (!text || !/\p{L}/u.test(text)) return null;
  if (text.length <= MAX_CHARS) return { el, text };
  const sentence = sentenceAt(x, y, el);
  return sentence ? { el, ...sentence } : null;
}

// One rectangle per line, so the highlighter follows the words.
function lineRects(block) {
  const range = block.range || document.createRange();
  if (!block.range) range.selectNodeContents(block.el);
  const out = [];
  for (const r of range.getClientRects()) {
    if (r.width < 2 || r.height < 6) continue;
    const line = out.find((l) => Math.abs(l.top - r.top) < r.height * 0.5);
    if (line) {
      line.left = Math.min(line.left, r.left);
      line.right = Math.max(line.right, r.right);
      line.bottom = Math.max(line.bottom, r.bottom);
    } else out.push({ top: r.top, bottom: r.bottom, left: r.left, right: r.right });
  }
  if (out.length === 0) {
    const b = block.el.getBoundingClientRect();
    out.push({ top: b.top, bottom: b.bottom, left: b.left, right: b.right });
  }
  return out;
}

function clearMarks() {
  layer?.querySelectorAll('.tr-hl').forEach((n) => n.remove());
}

function highlight(block) {
  const host = ensureLayer();
  clearMarks();
  const lines = lineRects(block);
  const total = lines.reduce((sum, l) => sum + (l.right - l.left), 0) || 1;
  let at = 0;
  for (const l of lines) {
    const width = l.right - l.left;
    const d = reducedMotion() ? 0 : (HOLD_MS * width) / total;
    const mark = document.createElement('div');
    mark.className = 'tr-hl';
    mark.style.cssText = `left:${l.left - 3}px;top:${l.top}px;width:${width + 6}px;height:${l.bottom - l.top}px;--d:${d}ms;--at:${at}ms`;
    host.append(mark);
    at += d;
  }
}

function place(card, block) {
  const box = (block.range || block.el).getBoundingClientRect();
  const width = Math.min(340, window.innerWidth - 24);
  const left = Math.max(12, Math.min(window.innerWidth - width - 12, box.left + box.width / 2 - width / 2));
  const height = card.offsetHeight;
  const floor = document.querySelector('.im-tabbar')?.getBoundingClientRect().top ?? window.innerHeight;
  const below = floor - 12 - box.bottom >= height + 12 || box.top < height + 24;
  card.classList.toggle('below', below);
  card.classList.toggle('above', !below);
  card.style.left = `${left}px`;
  card.style.top = below ? `${box.bottom + 12}px` : `${box.top - height - 12}px`;
  card.style.setProperty('--ax', `${Math.max(22, Math.min(width - 22, box.left + box.width / 2 - left))}px`);
}

function open(block) {
  pop?.card.remove(); // a card already open gives way; the new highlight stays
  const card = document.createElement('div');
  card.className = 'tr-pop';
  card.setAttribute('role', 'status');
  card.setAttribute('aria-live', 'polite');
  card.innerHTML = '<span class="tr-label">In inglese</span><span class="tr-wait" aria-label="Traduco…"><i></i><i></i><i></i></span>';
  ensureLayer().append(card);
  pop = { card, block };
  place(card, block);
}

function fill(text, note = 'Traduzione automatica') {
  if (!pop) return;
  const { card, block } = pop;
  card.querySelector('.tr-wait')?.remove();
  const en = document.createElement('p');
  en.className = 'tr-en';
  en.lang = 'en';
  en.textContent = text;
  const foot = document.createElement('span');
  foot.className = 'tr-foot';
  foot.textContent = note;
  card.append(en, foot);
  place(card, block);
}

function close(now = false) {
  clearMarks();
  if (!pop) return;
  const { card } = pop;
  pop = null;
  if (now || reducedMotion()) card.remove();
  else {
    card.classList.add('leaving');
    setTimeout(() => card.remove(), 160);
  }
}

// Already English? A rough count of the commonest small words of each language.
function looksEnglish(text) {
  const words = text.toLowerCase().match(/\p{L}+/gu) || [];
  const count = (re) => words.filter((w) => re.test(w)).length;
  const en = count(/^(the|and|you|your|to|of|is|are|for|with|this|that|it|in|on|what|which|before|after|an|at|by|from|or)$/);
  const it = count(/^(il|lo|la|gli|le|di|che|è|e|per|con|non|un|una|sono|mi|ti|si|ci|del|della|al|alla|nel|più|come|ma|se|questo|questa|ho|hai|ha|da)$/);
  return en > it && !/[àèéìòù]/i.test(text);
}

function readCache() {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
  } catch {
    return {};
  }
}

function remember(text, english) {
  try {
    const cache = readCache();
    delete cache[text];
    cache[text] = english;
    const keys = Object.keys(cache);
    for (const k of keys.slice(0, Math.max(0, keys.length - CACHE_SIZE))) delete cache[k];
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Storage full or switched off: no cache, translation still works.
  }
}

async function translate(block) {
  open(block);
  navigator.vibrate?.(8);
  hideTip(true);
  if (looksEnglish(block.text)) return fill('Questo testo è già in inglese.', 'Already in English');
  if (!AI_ENDPOINT) return fill('La traduzione non è attiva in questa versione.', 'Translation is off in this build');
  const cached = readCache()[block.text];
  if (cached) return fill(cached);
  try {
    const res = await fetch(`${AI_ENDPOINT}/translate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Allora-Id': aiPersonId() },
      body: JSON.stringify({ text: block.text }),
    });
    const data = await res.json().catch(() => ({}));
    if (pop?.block !== block) return; // closed, or another hold since
    if (res.ok && data.translation) {
      remember(block.text, data.translation);
      fill(data.translation);
    } else if (res.status === 429 && data.error === 'limit') fill('Hai usato le traduzioni di oggi: domani ricominci.', "Today's translations are used up");
    else if (res.status === 429) fill('Le traduzioni di oggi sono finite: riprova domani.', 'No more translations today');
    else if (res.status === 503) fill('Troppe richieste: riprova tra qualche secondo.', 'Busy: try again in a few seconds');
    else fill('Non riesco a tradurre adesso: riprova tra poco.', 'Translation unavailable right now');
  } catch {
    if (pop?.block === block) fill('Per tradurre serve la connessione a internet.', 'No internet connection');
  }
}

/*
 * The same translation for code that shows English on screen (the EN button):
 * resolves to the English, or null when it cannot be had (no connection, limit).
 */
const pending = new Map();
export function translateText(text) {
  const clean = tidy(text);
  if (!clean) return Promise.resolve(null);
  if (looksEnglish(clean)) return Promise.resolve(clean);
  const cached = readCache()[clean];
  if (cached) return Promise.resolve(cached);
  if (!AI_ENDPOINT) return Promise.resolve(null);
  if (pending.has(clean)) return pending.get(clean);
  const job = fetch(`${AI_ENDPOINT}/translate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Allora-Id': aiPersonId() },
    body: JSON.stringify({ text: clean.slice(0, MAX_CHARS) }),
  })
    .then((res) => res.json().then((data) => (res.ok && data.translation ? data.translation : null)))
    .then((english) => {
      if (english) remember(clean, english);
      return english;
    })
    .catch(() => null)
    .finally(() => pending.delete(clean));
  pending.set(clean, job);
  return job;
}

function cancelPress() {
  if (!press) return;
  clearTimeout(press.timer);
  press = null;
  if (!pop) clearMarks();
}

function onPointerDown(e) {
  swallowClick = false; // a new touch: only the click that ends a hold is swallowed
  if (pop && !e.target.closest?.('.tr-pop')) {
    close();
    swallowClick = true; // the tap that closes the card does nothing else
  }
  if (e.button > 0 || !e.isPrimary) return;
  const block = blockAt(e.clientX, e.clientY);
  if (!block) return;
  press = { id: e.pointerId, x: e.clientX, y: e.clientY, block };
  highlight(block);
  press.timer = setTimeout(() => {
    const held = press.block;
    press = null;
    swallowClick = true;
    translate(held);
  }, HOLD_MS);
}

function onPointerMove(e) {
  if (press && e.pointerId === press.id && Math.hypot(e.clientX - press.x, e.clientY - press.y) > MOVE_PX) cancelPress();
}

// A hold must not also press the button it was on.
function onClick(e) {
  if (!swallowClick) return;
  swallowClick = false;
  e.preventDefault();
  e.stopPropagation();
}

/* ---- The one-time tip ------------------------------------------------------
 * Shown once, the first time the main screens appear (after the intro), so
 * people learn that holding text translates it. "Ok" or a first hold closes it. */
let tipEl = null;

function hideTip(forever) {
  if (forever) {
    try {
      localStorage.setItem(TIP_KEY, '1');
    } catch {
      /* fine */
    }
  }
  tipEl?.remove();
  tipEl = null;
}

function showTip() {
  try {
    localStorage.setItem(TIP_KEY, '1');
  } catch {
    /* fine */
  }
  tipEl = document.createElement('div');
  tipEl.className = 'tr-tip';
  tipEl.setAttribute('role', 'status');
  tipEl.innerHTML =
    '<span class="tr-hand" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 20 20"><circle cx="10" cy="10" r="4.2" fill="#f5b82e"/><circle cx="10" cy="10" r="8.2" fill="none" stroke="#f5b82e" stroke-width="1.6" opacity="0.55"/></svg></span>' +
    '<div><b lang="it">Tieni premuto per tradurre</b><span lang="en">Press and hold any text to see it in English.</span></div>' +
    '<button type="button">Ok</button>';
  tipEl.querySelector('button').addEventListener('click', () => hideTip(true));
  document.body.append(tipEl);
}

function watchForTip() {
  try {
    if (!AI_ENDPOINT || localStorage.getItem(TIP_KEY)) return;
  } catch {
    return;
  }
  const ready = () => document.querySelector('.im-tabbar') && !document.querySelector('.im-intro');
  const go = () => setTimeout(() => ready() && !tipEl && showTip(), 1200);
  if (ready()) return go();
  const watcher = new MutationObserver(() => {
    if (!ready()) return;
    watcher.disconnect();
    go();
  });
  watcher.observe(document.body, { childList: true, subtree: true });
}

addEventListener('pointerdown', onPointerDown, true);
addEventListener('pointermove', onPointerMove, true);
addEventListener('pointerup', cancelPress, true);
addEventListener('pointercancel', cancelPress, true);
addEventListener('click', onClick, true);
addEventListener('contextmenu', (e) => (press || pop) && e.preventDefault(), true);
addEventListener('scroll', () => (cancelPress(), close()), true);
addEventListener('resize', () => close(true));
addEventListener('keydown', (e) => e.key === 'Escape' && close());
watchForTip();
