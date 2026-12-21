import jwt from 'jsonwebtoken';

// Makes the login token. It carries who you are:
//   id       → every feature uses req.user.id
//   username → comments shows it without another database query
// It is signed with JWT_SECRET, so nobody can change it without the server noticing.
export function signToken(user) {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is missing. Add it to server/.env.');
  }

  return jwt.sign(
    { id: user.id, username: user.username },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}
