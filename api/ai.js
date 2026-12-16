/**
 * BookNook's only server code: passes a prompt to the AI provider so the secret
 * key never reaches anyone's browser. It stores nothing and never logs what
 * readers send.
 *
 * Runs as a Vercel function in production and inside `npm run dev` locally.
 * Settings (Vercel → Settings → Environment Variables, or .env locally):
 *   AI_API_KEY   required: a Gemini API key from Google
 *   AI_MODEL     default: gemini-3.8-flash
 *   AI_BASE_URL  another OpenAI-compatible provider. Readers are told who gets
 *                their text, so change src/lib/ai.js (AI_COMPANY), which asks
 *                them again, and the Privacy page along with it.
 *
 * There are no accounts, so the checks below slow abuse down but can't fully
 * stop it. Keep a spending limit on the AI key itself.
 */
export const config = { maxDuration: 60 };

const MAX_PROMPT = 30000;
const PER_MINUTE = 15;
const SYSTEM =
  'You are the reading companion inside BookNook, a cozy private reading journal. Only help with books, reading and ' +
  'the reader’s own notes; briefly decline anything else. Follow the requested output format exactly. Avoid spoilers ' +
  'unless asked. Never judge or comment on the reader’s taste, identity or background.';

const recent = new Map(); // ip -> request times (per running copy of this function)
function tooMany(ip, now = Date.now()) {
  if (recent.size > 5000) recent.clear();
  const times = (recent.get(ip) || []).filter((t) => now - t < 60000);
  times.push(now);
  recent.set(ip, times);
  return times.length > PER_MINUTE;
}

/** Only BookNook's own pages may call this from a browser. */
function fromOurPage({ headers }) {
  try {
    return new URL(headers.origin).host === (headers['x-forwarded-host'] || headers.host);
  } catch {
    return false;
  }
}

async function readBody(req) {
  if (req.body !== undefined) return typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > MAX_PROMPT * 4) return {};
  }
  return JSON.parse(raw);
}

export default async function handler(req, res, env = process.env) {
  const send = (status, body) => {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify(body));
  };

  if (req.method !== 'POST') return send(405, { message: 'Not allowed.' });
  if (!fromOurPage(req)) return send(403, { message: 'Not allowed.' });
  const ip = req.headers['x-real-ip'] || req.socket?.remoteAddress || 'unknown';
  if (tooMany(ip)) return send(429, { message: 'That’s a lot of questions at once. Give it a minute and try again.' });

  let prompt;
  try {
    prompt = (await readBody(req))?.prompt;
  } catch {
    /* handled below */
  }
  if (typeof prompt !== 'string' || !prompt.trim()) return send(400, { message: 'A prompt is required.' });
  if (prompt.length > MAX_PROMPT) return send(413, { message: 'That’s too much text for the AI to read at once.' });
  // Keys are often pasted with quotes or a stray space around them.
  const key = (env.AI_API_KEY || '').trim().replace(/^["']|["']$/g, '').trim();
  if (!key) return send(503, { message: 'AI features aren’t set up yet.' });

  try {
    const response = await fetch(`${env.AI_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta/openai'}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: env.AI_MODEL || 'gemini-3.8-flash',
        messages: [
          { role: 'system', content: SYSTEM },
          { role: 'user', content: prompt },
        ],
        temperature: 0.8,
        // Thinking counts toward the limit, so keep it short and leave room to answer.
        reasoning_effort: 'low',
        max_completion_tokens: 8192,
      }),
      signal: AbortSignal.timeout(50000),
    });
    if (!response.ok) {
      console.error('AI provider answered', response.status);
      // Google answers 400, not 401, when it doesn't accept a key.
      const badKey = response.status === 400 && /api key/i.test(await response.text().catch(() => ''));
      // Say which setting is wrong when trying again can't help. Never the provider's own words.
      const problem = {
        401: [503, 'AI features aren’t set up correctly: the AI key was refused.'],
        403: [503, 'AI features aren’t set up correctly: the AI key isn’t allowed to do this.'],
        404: [503, 'AI features aren’t set up correctly: the AI model wasn’t found.'],
        429: [429, 'The AI is busy right now. Try again in a little while.'],
      }[badKey ? 401 : response.status] || [502, 'The AI couldn’t answer. Try again shortly.'];
      return send(problem[0], { message: problem[1] });
    }
    const text = (await response.json()).choices?.[0]?.message?.content?.trim();
    return text ? send(200, { text }) : send(502, { message: 'The AI didn’t answer. Try again.' });
  } catch (err) {
    console.error('AI request failed:', err.name);
    return send(502, { message: 'The AI couldn’t be reached. Try again shortly.' });
  }
}
