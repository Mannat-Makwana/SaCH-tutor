import { createClient } from '@supabase/supabase-js';
import { fail } from './http.js';

let client = null;

// Server-only client with the service role key. Never sent to the browser.
export function db() {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) fail(500, 'not_configured', 'The server is missing database settings.');
  client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}

export function must({ data, error }, what = 'database') {
  if (error) {
    console.error(`[${what}]`, error);
    fail(500, 'db_error', 'Could not reach the database. Your progress is saved on this phone.');
  }
  return data;
}
