// Rules for passwords and usernames, checked in one place.
// Each function returns an error message, or '' when the value is fine,
// so a controller can do:  const problem = checkPassword(pw); if (problem) throw httpError(400, problem);

// The website shows the same rules as a live checklist (client/src/utils/validateAuth.js).
// If you change a rule here, change it there too.
export function checkPassword(password) {
  if (typeof password !== 'string' || password.length < 8) {
    return 'Password must be at least 8 characters';
  }
  // bcrypt only reads the first 72 bytes. Anything after that would be ignored
  // without telling anyone, so we refuse it instead.
  if (Buffer.byteLength(password) > 72) {
    return 'Password must be at most 72 characters';
  }
  if (!/[a-zA-Z]/.test(password)) return 'Password must contain a letter';
  if (!/[0-9]/.test(password)) return 'Password must contain a number';
  return '';
}

// Same rules as the username field in models/User.js.
// Used before the database is asked anything (e.g. "is this name free?").
export function checkUsername(username) {
  if (typeof username !== 'string') return 'Username is required';
  const name = username.trim().toLowerCase();
  if (name.length < 3) return 'Username must be at least 3 characters';
  if (name.length > 20) return 'Username must be at most 20 characters';
  if (!/^[a-z0-9_-]+$/.test(name)) return 'Username can only use letters, numbers, - and _';
  return '';
}
