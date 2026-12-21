import { httpError } from '../utils/httpError.js';

// Slows down password guessing.
// After 5 wrong passwords for the same name from the same computer (IP address)
// within 15 minutes, login for that name is blocked until the 15 minutes are over.
// A correct password clears the count.
//
// The counts live in memory (a Map), so they reset when the server restarts.
// That's fine for this project; a big site would keep them in a shared store like Redis.

const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes in milliseconds

// key "ip|name" → { count, firstAt }   firstAt = time of the first failure in this window
const failures = new Map();

function keyFor(req) {
  const name = String(req.body?.emailOrUsername ?? '').trim().toLowerCase();
  return `${req.ip}|${name}`;
}

// Forget windows that are over, so the Map doesn't grow forever.
function removeOldEntries(now) {
  for (const [key, entry] of failures) {
    if (now - entry.firstAt > WINDOW_MS) failures.delete(key);
  }
}

// Goes in front of the login controller:  router.post('/login', loginLimiter, login)
export function loginLimiter(req, res, next) {
  const key = keyFor(req);
  const now = Date.now();
  const entry = failures.get(key);

  if (entry && now - entry.firstAt > WINDOW_MS) {
    failures.delete(key); // the window is over: start fresh
  } else if (entry && entry.count >= MAX_FAILURES) {
    const minutesLeft = Math.ceil((entry.firstAt + WINDOW_MS - now) / 60000);
    const unit = minutesLeft === 1 ? 'minute' : 'minutes';
    throw httpError(429, `Too many attempts. Try again in ${minutesLeft} ${unit}.`);
  }

  // We don't know yet if the password is right: the controller decides that.
  // 'finish' runs after the answer is sent, so we can look at its status code.
  res.on('finish', () => {
    if (res.statusCode === 401) {
      const current = failures.get(key);
      if (current) current.count += 1;
      else failures.set(key, { count: 1, firstAt: now });
      if (failures.size > 1000) removeOldEntries(now);
    } else if (res.statusCode === 200) {
      failures.delete(key); // logged in: forget the old mistakes
    }
  });

  next();
}

// Only for tests: start with no counts.
export function resetLoginLimiter() {
  failures.clear();
}
