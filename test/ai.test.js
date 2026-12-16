import { describe, it, expect, vi, afterEach } from 'vitest';
import handler from '../api/ai';

afterEach(() => vi.unstubAllGlobals());
let ip = 0;
async function call({ method = 'POST', origin = 'https://booknook.test', body = { prompt: 'hi' }, env = { AI_API_KEY: 'secret' }, from = `ip${++ip}` } = {}) {
  const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(t) { this.text = t; } };
  await handler({ method, body, headers: { host: 'booknook.test', origin, 'x-real-ip': from } }, res, env);
  return { status: res.statusCode, text: res.text };
}
const provider = (status, content) => {
  const f = vi.fn(async () => ({ ok: status === 200, status, text: async () => content, json: async () => ({ choices: [{ message: { content } }] }) }));
  vi.stubGlobal('fetch', f);
  return f;
};

describe('AI function', () => {
  it('passes the prompt on and returns only the answer', async () => {
    const f = provider(200, 'Hello');
    const r = await call();
    expect(r).toEqual({ status: 200, text: '{"text":"Hello"}' });
    expect(f.mock.calls[0][1].headers.Authorization).toBe('Bearer secret');
  });
  it('turns away other sites, bad requests, and unset keys without calling the AI', async () => {
    const f = provider(200, 'x');
    expect((await call({ origin: 'https://evil.test' })).status).toBe(403);
    expect((await call({ origin: '' })).status).toBe(403);
    expect((await call({ method: 'GET' })).status).toBe(405);
    expect((await call({ body: {} })).status).toBe(400);
    expect((await call({ body: '{oops' })).status).toBe(400);
    expect((await call({ body: { prompt: 'x'.repeat(30001) } })).status).toBe(413);
    expect((await call({ env: {} })).status).toBe(503);
    expect(f).not.toHaveBeenCalled();
  });
  it('limits bursts per person', async () => {
    provider(200, 'x');
    const all = [];
    for (let i = 0; i < 17; i++) all.push((await call({ from: 'same' })).status);
    expect(all.filter((s) => s === 429)).toHaveLength(2);
    expect((await call({ from: 'other' })).status).toBe(200);
  });
  it('never leaks the key or provider errors', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    provider(401, 'bad key secret');
    const r = await call();
    expect(r.status).toBe(503);
    expect(r.text).toContain('key was refused');
    expect(r.text).not.toContain('secret');
    provider(500, 'secret');
    expect((await call()).status).toBe(502);
  });
  it('recognizes Google’s way of refusing a key, and other bad requests', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    provider(400, '[{"error":{"message":"Please pass a valid API key"}}]');
    expect((await call()).text).toContain('key was refused');
    provider(400, '{"error":{"message":"about secret things","status":"FAILED_PRECONDITION"}}');
    const r = await call();
    expect(r.status).toBe(502);
    expect(JSON.parse(r.text).code).toBe('400 FAILED_PRECONDITION');
    expect(r.text).not.toContain('secret things');
  });
  it('asks again without extra settings when a model doesn’t take them', async () => {
    const bodies = [];
    vi.stubGlobal('fetch', vi.fn(async (_, { body }) => {
      bodies.push(JSON.parse(body));
      return bodies.length === 1
        ? { ok: false, status: 400, text: async () => '{"status":"INVALID_ARGUMENT"}' }
        : { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: 'Hello' } }] }) };
    }));
    expect((await call()).text).toBe('{"text":"Hello"}');
    expect(Object.keys(bodies[1])).toEqual(['model', 'messages']);
  });
  it('forgives quotes and spaces pasted around the key', async () => {
    const f = provider(200, 'Hello');
    await call({ env: { AI_API_KEY: ' "secret" ' } });
    expect(f.mock.calls[0][1].headers.Authorization).toBe('Bearer secret');
    expect((await call({ env: { AI_API_KEY: ' "" ' } })).status).toBe(503);
  });
});
