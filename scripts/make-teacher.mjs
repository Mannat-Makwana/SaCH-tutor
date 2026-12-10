// Prints a TEACHER_ACCOUNTS entry. Usage: node scripts/make-teacher.mjs <username> <password> <CLASS-CODE>[,<CLASS-CODE>] [display name]
import { hashSecret } from '../api/_lib/auth.js';
const [username, password, codes, ...name] = process.argv.slice(2);
if (!username || !password || !codes) {
  console.error('Usage: node scripts/make-teacher.mjs <username> <password> <CLASS-CODE>[,<CLASS-CODE>] [display name]');
  process.exit(1);
}
console.log(JSON.stringify({ username: username.toLowerCase(), name: name.join(' ') || username, hash: hashSecret(password), classes: codes.split(',').map((c) => c.trim().toUpperCase()) }));
