import { db } from './db.js';
import { fail } from './http.js';

const LIMITS = { doubt: 20, explain: 30 }; // per student per hour

export async function checkRate(studentId, routeName) {
  const hour = new Date();
  hour.setMinutes(0, 0, 0);
  const { data, error } = await db().rpc('bump_ai_usage', { p_student: studentId, p_route: routeName, p_window: hour.toISOString() });
  if (error) {
    console.warn('[ratelimit] skipped', error.message);
    return; // never block a child because the counter failed
  }
  if (typeof data === 'number' && data > (LIMITS[routeName] || 30)) {
    fail(429, 'rate_limited', "You've asked a lot this hour. Take a short break and try again soon.");
  }
}

// In-memory limiter for teacher logins (per warm instance; good enough for a demo).
const attempts = new Map();
export function teacherLoginGuard(key) {
  const now = Date.now();
  const list = (attempts.get(key) || []).filter((t) => now - t < 60_000);
  if (list.length >= 5) fail(429, 'rate_limited', 'Too many tries. Wait a minute and try again.');
  list.push(now);
  attempts.set(key, list);
}
