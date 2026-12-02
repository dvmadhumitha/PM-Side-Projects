/**
 * Allora AI gatekeeper (a Cloudflare Worker).
 *
 * The Allora app never holds the Mistral key. It sends its AI requests here;
 * this Worker keeps the key as a secret, counts each person's calls, and passes
 * allowed requests on to Mistral.
 *
 *   - 20 Mistral calls per person per day (a "person" is one phone or browser).
 *   - A per-network backstop and a total daily ceiling, so nobody can run up the
 *     bill by posing as many phones.
 *   - Days follow Italian time.
 *
 * Needs two things in the Cloudflare dashboard:
 *   - a D1 database bound to this Worker as DB
 *   - a secret named MISTRAL_API_KEY
 * Open the Worker's address in a browser to check both are in place.
 */

const LIMIT_PER_PERSON = 20; // Mistral calls per phone or browser per day
const LIMIT_PER_NETWORK = 100; // per internet connection per day (a family or office shares one)
const LIMIT_TOTAL = 1000; // everyone together per day: the ceiling on the Mistral bill
const TIME_ZONE = 'Europe/Rome'; // when "a day" starts and ends

const MODEL = 'mistral-small-latest';
const MAX_TOKENS = 2500; // longest reply Mistral may write (the role-play report is the longest)
const MAX_MESSAGES = 40; // longest conversation the app may send in one call
const MAX_CHARS = 24000;
const MISTRAL_URL = 'https://api.mistral.ai/v1/chat/completions';

// Where the app runs: the website, the Android app and the iPhone app.
const ALLOWED_ORIGINS = ['https://dvmadhumitha.github.io', 'https://localhost', 'capacitor://localhost'];
// Also allowed while developing on a computer.
const DEV_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

let tableReady = false;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';
    const cors = corsHeaders(origin);

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    // Health check: open the Worker's address in a browser after setting it up.
    if (request.method === 'GET' && url.pathname === '/') {
      return json(
        {
          ok: Boolean(env.MISTRAL_API_KEY && env.DB),
          mistralKey: env.MISTRAL_API_KEY ? 'set' : 'missing: add the secret MISTRAL_API_KEY',
          database: env.DB ? 'connected' : 'missing: bind a D1 database as DB',
          limitPerPersonPerDay: LIMIT_PER_PERSON,
        },
        200,
        cors,
      );
    }

    if (!cors['Access-Control-Allow-Origin']) return json({ error: 'origin' }, 403, cors);
    if (!env.MISTRAL_API_KEY || !env.DB) return json({ error: 'config' }, 500, cors);

    const person = request.headers.get('X-Allora-Id') || '';
    if (!/^[A-Za-z0-9-]{8,64}$/.test(person)) return json({ error: 'id' }, 400, cors);

    const day = env.TEST_TODAY || today();
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    // The network is stored only as a one-way hash that changes every day.
    const keys = [`${day}|person|${person}`, `${day}|net|${await hash(`${day}|${ip}`)}`, `${day}|all`];

    await ensureTable(env.DB);
    const used = await readCounts(env.DB, keys);

    if (request.method === 'GET' && url.pathname === '/quota') {
      return json(quota(used.person), 200, cors);
    }

    if (request.method !== 'POST' || url.pathname !== '/chat') return json({ error: 'not-found' }, 404, cors);

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: 'bad-request' }, 400, cors);
    }
    const messages = cleanMessages(body && body.messages);
    if (!messages) return json({ error: 'bad-request' }, 400, cors);

    // Turn away calls over a limit before counting anything.
    const over = overLimit(used);
    if (over) return json({ error: over, ...quota(used.person) }, 429, cors);

    // Count this call, then check again in case two calls arrived together.
    const counted = await increment(env.DB, keys, +1);
    const overNow = overLimit(counted, 1);
    if (overNow) {
      await increment(env.DB, keys, -1);
      return json({ error: overNow, ...quota(used.person) }, 429, cors);
    }

    // Now and then, clear the counts of earlier days.
    if (Math.random() < 0.02) ctx.waitUntil(env.DB.prepare('DELETE FROM usage WHERE k < ?1').bind(day).run());

    const temperature = clamp(Number(body.temperature ?? 0.6), 0, 1);
    const maxTokens = clamp(Math.round(Number(body.max_tokens) || MAX_TOKENS), 50, MAX_TOKENS);
    const payload = { model: MODEL, messages, temperature, max_tokens: maxTokens };
    if (body.json === true) payload.response_format = { type: 'json_object' };

    let answer;
    try {
      answer = await fetch(env.MISTRAL_URL || MISTRAL_URL, {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.MISTRAL_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch {
      answer = null;
    }

    if (!answer || !answer.ok) {
      // A failed call does not count against anyone.
      await increment(env.DB, keys, -1);
      const status = answer ? answer.status : 0;
      const error = status === 401 || status === 403 ? 'config' : status === 429 ? 'busy' : 'upstream';
      // Mistral's own reason (never the key), so a failure can be diagnosed:
      // it is in the answer and in the Worker's logs (Observability → Logs).
      const reason = answer ? await mistralReason(answer) : 'Mistral could not be reached';
      console.log('Mistral refused the call', status, reason);
      return json({ error, mistral: status, reason, ...quota(used.person) }, status === 429 ? 503 : 502, cors);
    }

    const data = await answer.json().catch(() => null);
    const content = data?.choices?.[0]?.message?.content;
    return json({ content: typeof content === 'string' ? content : '', ...quota(counted.person) }, 200, cors);
  },
};

// Mistral's error message, shortened: for example "Invalid model" or "No active plan".
async function mistralReason(answer) {
  const text = await answer.text().catch(() => '');
  let message = text;
  try {
    const data = JSON.parse(text);
    message = data.message || data.detail || data.error || text;
    if (typeof message !== 'string') message = JSON.stringify(message);
  } catch {}
  return message.slice(0, 200);
}

function overLimit(used, slack = 0) {
  if (used.person > LIMIT_PER_PERSON - 1 + slack) return 'limit';
  if (used.network > LIMIT_PER_NETWORK - 1 + slack) return 'network-limit';
  if (used.total > LIMIT_TOTAL - 1 + slack) return 'busy';
  return null;
}

function quota(usedByPerson) {
  return { limit: LIMIT_PER_PERSON, remaining: Math.max(0, LIMIT_PER_PERSON - usedByPerson) };
}

async function ensureTable(db) {
  if (tableReady) return;
  await db.prepare('CREATE TABLE IF NOT EXISTS usage (k TEXT PRIMARY KEY, n INTEGER NOT NULL)').run();
  tableReady = true;
}

async function readCounts(db, [personKey, netKey, allKey]) {
  const { results } = await db.prepare('SELECT k, n FROM usage WHERE k IN (?1, ?2, ?3)').bind(personKey, netKey, allKey).all();
  const n = Object.fromEntries(results.map((row) => [row.k, row.n]));
  return { person: n[personKey] || 0, network: n[netKey] || 0, total: n[allKey] || 0 };
}

async function increment(db, keys, by) {
  const add = db.prepare('INSERT INTO usage (k, n) VALUES (?1, ?2) ON CONFLICT(k) DO UPDATE SET n = n + ?2 RETURNING n');
  const results = await db.batch(keys.map((k) => add.bind(k, by)));
  const [person, network, total] = results.map((r) => r.results?.[0]?.n ?? 0);
  return { person, network, total };
}

function cleanMessages(list) {
  if (!Array.isArray(list) || list.length === 0 || list.length > MAX_MESSAGES) return null;
  let chars = 0;
  const out = [];
  for (const m of list) {
    if (!m || !['system', 'user', 'assistant'].includes(m.role) || typeof m.content !== 'string') return null;
    chars += m.content.length;
    out.push({ role: m.role, content: m.content });
  }
  return chars > 0 && chars <= MAX_CHARS ? out : null;
}

function corsHeaders(origin) {
  const allowed = ALLOWED_ORIGINS.includes(origin) || DEV_ORIGIN.test(origin);
  const headers = {
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Allora-Id',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
  if (allowed) headers['Access-Control-Allow-Origin'] = origin;
  return headers;
}

function json(value, status, headers) {
  return new Response(JSON.stringify(value), { status, headers: { ...headers, 'Content-Type': 'application/json' } });
}

function today() {
  // en-CA writes dates as YYYY-MM-DD, which also sorts in date order.
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

async function hash(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function clamp(value, min, max) {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;
}
