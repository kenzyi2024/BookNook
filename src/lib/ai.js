/**
 * AI requests. BookNook is private by default, so nothing is sent until the
 * reader has said yes once; they can turn it off again in Settings.
 */
const KEY = 'booknook_ai'; // 'off' | 'on:<company>' | unset (not asked yet)

/** Who gets the text. A yes counts only for the company the reader was told about. */
export const AI_COMPANY = 'Google';

/** 'on', 'off', or null if the reader hasn't been asked about this company. */
export function aiSetting() {
  try {
    const saved = localStorage.getItem(KEY);
    return saved === 'off' ? 'off' : saved === `on:${AI_COMPANY}` ? 'on' : null;
  } catch {
    return null;
  }
}
export function setAiSetting(on) {
  try {
    localStorage.setItem(KEY, on ? `on:${AI_COMPANY}` : 'off');
  } catch {
    /* private mode: we'll ask again next time */
  }
}

let asker = null;
let asking = null;
/** <AiPermission> registers the function that shows the question. */
export function onAskForAi(fn) {
  asker = fn;
  return () => { if (asker === fn) asker = null; };
}

async function allowed() {
  const setting = aiSetting();
  if (setting) return setting === 'on';
  if (!asker) return false;
  // Several features asking at once share one question.
  asking ??= asker().finally(() => { asking = null; });
  return asking;
}

export async function generateAI(prompt) {
  if (!(await allowed())) {
    throw new Error('AI features are off. You can turn them on in Settings.');
  }
  let res;
  try {
    res = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
    });
  } catch {
    throw new Error('AI features need an internet connection. Everything else works offline.');
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.text) throw new Error(body.message || 'The AI couldn’t answer. Try again shortly.');
  return body.text;
}
