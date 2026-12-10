import { parseJsonLoose } from './validate.js';

const ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';

export const model = () => process.env.GROQ_MODEL || 'openai/gpt-oss-120b';

// Returns parsed JSON or null. Never throws: callers fall back to pre-written content.
export async function askJson(prompt, { timeoutMs = 7000, maxTokens = 1200 } = {}) {
  const key = process.env.GROQ_API_KEY;
  if (!key) return { json: null, reason: 'no_key' };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(ENDPOINT, {
      method: 'POST',
      signal: ctrl.signal,
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: model(),
        temperature: 0.3,
        max_tokens: maxTokens,
        ...(model().startsWith('openai/gpt-oss') ? { reasoning_effort: 'low' } : {}),
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: 'You reply with a single JSON object and nothing else.' },
          { role: 'user', content: prompt }
        ]
      })
    });
    if (!r.ok) {
      console.warn('[groq] status', r.status);
      return { json: null, reason: r.status === 429 ? 'rate_limited' : `http_${r.status}` };
    }
    const data = await r.json();
    const text = data?.choices?.[0]?.message?.content;
    const json = parseJsonLoose(text);
    return { json, reason: json ? 'ok' : 'bad_json' };
  } catch (e) {
    return { json: null, reason: e.name === 'AbortError' ? 'timeout' : 'network' };
  } finally {
    clearTimeout(timer);
  }
}
