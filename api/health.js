import { route } from './_lib/http.js';
import { db } from './_lib/db.js';

export default route(['GET'], async () => {
  let dbStatus = 'ok';
  try {
    const { error } = await db().from('classes').select('id', { head: true, count: 'exact' });
    if (error) dbStatus = 'error';
  } catch {
    dbStatus = 'not_configured';
  }
  return {
    db: dbStatus,
    ai: process.env.GROQ_API_KEY ? 'configured' : 'fallback_only',
    session: process.env.SESSION_SECRET ? 'ok' : 'missing',
    time: new Date().toISOString()
  };
});
