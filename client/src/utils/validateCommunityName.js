// Checks a community name before it is sent to the server.
// Returns an error message, or '' if the name is fine.
// The rules are the same as in server/src/models/Community.js.
export function validateCommunityName(name) {
    if (!name || name.length < 3 || name.length > 21) {
    return 'Name must be 3 to 21 characters'
  }
  if (!/^[a-zA-Z0-9_]+$/.test(name)) {
    return 'Use only letters, numbers and underscores'
  }
  return '';
}
