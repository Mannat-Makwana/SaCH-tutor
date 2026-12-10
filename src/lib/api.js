// Small fetch wrapper: JSON in/out, timeout, friendly errors. Never shows raw errors to children.

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function api(path, { method = 'GET', body, token, timeoutMs = 10000, keepalive = false } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(`/api/${path}`, {
      method,
      signal: ctrl.signal,
      keepalive,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined
    });
    let data = null;
    try {
      data = await r.json();
    } catch {
      data = null;
    }
    if (!r.ok) {
      throw new ApiError(r.status, data?.error?.code || 'http_error', data?.error?.message || 'Something went wrong. Please try again.');
    }
    return data;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError(0, 'offline', 'No signal right now. Please try again in a moment.');
  } finally {
    clearTimeout(timer);
  }
}
