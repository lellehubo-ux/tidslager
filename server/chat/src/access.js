// Access codes and CORS. A code is entered once per device; there is no login and no user account.
import { createHash, timingSafeEqual } from 'node:crypto';

const digest = (value) => createHash('sha256').update(value, 'utf8').digest();

/** Short hash of a code for counting and logs, so the code itself is never stored. */
export function hashCode(code) {
  return digest(code).toString('hex').slice(0, 12);
}

/** True when `given` matches one of the configured codes. Compares hashes in constant time. */
export function isValidCode(given, codes) {
  if (typeof given !== 'string' || !given.trim() || codes.length === 0) return false;
  const g = digest(given.trim());
  let ok = false;
  for (const code of codes) ok = timingSafeEqual(g, digest(code)) || ok;
  return ok;
}

/** Reads the code from "Authorization: Bearer <code>". */
export function codeFromRequest(req) {
  const header = req.get('authorization') ?? '';
  const match = /^Bearer\s+(.+)$/i.exec(header);
  return match ? match[1].trim() : '';
}

/** Express middleware: CORS headers only for allowed origins. Other origins get no CORS headers at all. */
export function cors(allowedOrigins) {
  return (req, res, next) => {
    const origin = req.get('origin');
    if (origin && allowedOrigins.includes(origin)) {
      res.set('Access-Control-Allow-Origin', origin);
      res.set('Vary', 'Origin');
      res.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.set('Access-Control-Allow-Headers', 'Authorization, Content-Type');
      res.set('Access-Control-Max-Age', '600');
    }
    if (req.method === 'OPTIONS') {
      res.status(origin && allowedOrigins.includes(origin) ? 204 : 403).end();
      return;
    }
    next();
  };
}
