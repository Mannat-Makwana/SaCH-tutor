import { verifyToken, bearer } from './auth.js';

export class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const fail = (status, code, message) => {
  throw new HttpError(status, code, message);
};

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      try { return JSON.parse(req.body || '{}'); } catch { fail(400, 'bad_json', 'The request body is not valid JSON.'); }
    }
    return req.body || {};
  }
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > 200_000) fail(413, 'too_large', 'The request is too large.');
    chunks.push(c);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw) return {};
  try { return JSON.parse(raw); } catch { fail(400, 'bad_json', 'The request body is not valid JSON.'); }
}

export function requireRole(req, role) {
  const secret = process.env.SESSION_SECRET;
  if (!secret) fail(500, 'not_configured', 'The server is missing SESSION_SECRET.');
  const payload = verifyToken(bearer(req), secret);
  if (!payload || payload.role !== role) fail(401, 'unauthorized', 'Please log in again.');
  return payload;
}

// Wraps a route: method check, JSON body, uniform errors.
export function route(methods, handler) {
  return async (req, res) => {
    try {
      if (!methods.includes(req.method)) fail(405, 'method_not_allowed', `Use ${methods.join(' or ')}.`);
      const body = req.method === 'GET' ? {} : await readBody(req);
      const url = new URL(req.url, 'http://local');
      const out = await handler({ req, body, query: Object.fromEntries(url.searchParams) });
      send(res, 200, out);
    } catch (e) {
      if (e instanceof HttpError) return send(res, e.status, { error: { code: e.code, message: e.message } });
      console.error('[api error]', e);
      send(res, 500, { error: { code: 'server_error', message: 'Something went wrong on the server.' } });
    }
  };
}
