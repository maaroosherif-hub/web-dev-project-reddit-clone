import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import User from '../models/User.js';
import { httpError } from '../utils/httpError.js';
import { signToken } from '../utils/token.js';
import { checkPassword, checkUsername } from '../utils/validation.js';
import { sendResetEmail } from '../utils/sendResetEmail.js';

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

// ---- Forgot password ----

const RESET_MINUTES = 30; // how long a reset link works

// The reset code is 64 random characters, so nobody can guess it. That's why a fast
// hash (sha256) is enough here, unlike passwords, which need slow bcrypt because
// people pick easy ones. A fast hash also lets us FIND the user by it.
function hashResetCode(code) {
  return crypto.createHash('sha256').update(code).digest('hex');
}

// POST /api/auth/forgot-password   body: { email }   → { message }
// Always the same answer, whether the email has an account or not,
// so nobody can use this page to find out who is registered.
export async function forgotPassword(req, res, next) {
  try {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    if (!email) throw httpError(400, 'Enter your email');

    const user = await User.findOne({ email });
    if (user) {
      const code = crypto.randomBytes(32).toString('hex'); // the secret part of the link
      // We save only its HASH (like a password). If the database leaked,
      // the hashes couldn't be used to reset anyone's password.
      user.passwordResetHash = hashResetCode(code);
      user.passwordResetExpires = new Date(Date.now() + RESET_MINUTES * 60 * 1000);
      await user.save();

      const website = process.env.CLIENT_URL || 'http://localhost:5173';
      await sendResetEmail(user.email, `${website}/reset-password?code=${code}`);
    }

    res.json({
      message: `If an account uses that email, we sent it a reset link. It works for ${RESET_MINUTES} minutes.`,
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/reset-password   body: { code, newPassword }   → { token, user }
// Sets the new password and logs the user in, like signup.
export async function resetPassword(req, res, next) {
  try {
    const { code, newPassword } = req.body ?? {};
    const badLink = 'This reset link is wrong or has expired. Ask for a new one.';
    if (typeof code !== 'string' || !code) throw httpError(400, badLink);

    // Find the user whose saved hash matches, and whose link hasn't expired yet ($gt = greater than).
    const user = await User.findOne({
      passwordResetHash: hashResetCode(code),
      passwordResetExpires: { $gt: new Date() },
    });
    if (!user) throw httpError(400, badLink);

    // Same rules as signup.
    const problem = checkPassword(newPassword);
    if (problem) throw httpError(400, problem);

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    // Used once: delete the code so the same link can't be used again.
    user.passwordResetHash = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    res.json({ token: signToken(user), user });
  } catch (err) {
    next(err);
  }
}
