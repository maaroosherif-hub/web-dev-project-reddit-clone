import bcrypt from 'bcrypt';
import User from '../models/User.js';
import { httpError } from '../utils/httpError.js';
import { signToken } from '../utils/token.js';
import { checkPassword, checkUsername } from '../utils/validation.js';

// POST /api/auth/signup   body: { username, email, password }
export async function signup(req, res, next) {
  try {
    const { username, email, password } = req.body ?? {};

    // The model only ever sees the hash, so the password is checked here.
    // checkPassword returns '' when the password is fine, or the problem.
    const passwordProblem = checkPassword(password);
    if (passwordProblem) throw httpError(400, passwordProblem);

    // 12 = cost factor: how slow hashing is on purpose. Each +1 doubles the work.
    const passwordHash = await bcrypt.hash(password, 12);

    // The model checks username and email. A broken rule throws a ValidationError,
    // and app.js turns it into a 400 with the rule's message.
    const user = await User.create({ username, email, passwordHash });

    res.status(201).json({ token: signToken(user), user });
  } catch (err) {
    // 11000 = MongoDB's "duplicate key" error, from the unique indexes.
    if (err.code === 11000) {
      const field = Object.keys(err.keyValue ?? {})[0] || 'username';
      return next(httpError(409, `That ${field} is taken`));
    }
    next(err);
  }
}

// POST /api/auth/login   body: { emailOrUsername, password }
export async function login(req, res, next) {
  try {
    const { emailOrUsername, password } = req.body ?? {};

    if (!emailOrUsername || !password) {
      throw httpError(400, 'Enter your email or username and your password');
    }

    // String() also stops tricks like sending { "$ne": null } instead of a name.
    const id = String(emailOrUsername).trim().toLowerCase();

    // '+passwordHash' brings back the hidden field for this one query.
    const user = await User.findOne({ $or: [{ email: id }, { username: id }] }).select('+passwordHash');

    // Same message for "no such user" and "wrong password",
    // so nobody can use login to find out which usernames exist.
    const ok = user && (await bcrypt.compare(String(password), user.passwordHash));
    if (!ok) throw httpError(401, 'Invalid username or password');

    // toJSON in User.js removes the hash before it is sent.
    res.json({ token: signToken(user), user });
  } catch (err) {
    next(err);
  }
}

// GET /api/auth/me   (needs requireAuth) → who am I? Used when the page reloads.
export async function getMe(req, res, next) {
  try {
    const user = await User.findById(req.user.id);

    // The token is valid but the account is gone → treat as logged out.
    if (!user) throw httpError(401, 'You need to log in');

    res.json({ user });
  } catch (err) {
    next(err);
  }
}

// GET /api/auth/username-available?username=marwan   → { available, message }
// The sign-up form asks this while you type, before you press Sign Up.
// It is only a hint: two people could still race for the same name, and the
// unique index in User.js (→ 409 in signup) is what really protects it.
export async function usernameAvailable(req, res, next) {
  try {
    const username = String(req.query.username ?? '');

    // A name that breaks the rules is never available: say why.
    const problem = checkUsername(username);
    if (problem) return res.json({ available: false, message: problem });

    // exists() is cheaper than findOne(): it only answers "is there one?".
    const taken = await User.exists({ username: username.trim().toLowerCase() });
    res.json({ available: !taken, message: taken ? 'That username is taken' : '' });
  } catch (err) {
    next(err);
  }
}
