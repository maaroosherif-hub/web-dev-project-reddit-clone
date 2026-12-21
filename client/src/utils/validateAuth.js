// The same rules the server uses (server/src/utils/validation.js and models/User.js).
// Checking here first gives instant feedback while typing. The server still checks
// everything, because anyone can skip the website and send requests directly.

// Shown as a live checklist under the password field (PasswordChecklist).
export const passwordRules = [
  { label: 'At least 8 characters', test: (password) => password.length >= 8 },
  { label: 'At least one letter', test: (password) => /[a-zA-Z]/.test(password) },
  { label: 'At least one number', test: (password) => /[0-9]/.test(password) },
];

export function isPasswordValid(password) {
  return passwordRules.every((rule) => rule.test(password));
}

// Returns the problem, or '' if the username is fine.
export function validateUsername(username) {
  const name = username.trim().toLowerCase();
  if (name.length < 3) return 'Username must be at least 3 characters';
  if (name.length > 20) return 'Username must be at most 20 characters';
  if (!/^[a-z0-9_-]+$/.test(name)) return 'Username can only use letters, numbers, - and _';
  return '';
}

// Returns the problem, or '' if the email looks fine.
export function validateEmail(email) {
  return /^\S+@\S+\.\S+$/.test(email.trim()) ? '' : 'Enter a valid email';
}
