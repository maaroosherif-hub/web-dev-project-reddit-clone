import { createContext, useContext } from 'react';

// "Who is logged in?" shared with every component, without passing props down.
// AuthProvider (AuthProvider.jsx) fills it in; any component reads it with useAuth().
export const AuthContext = createContext(null);

// In any component:
//   const { user, login, logout, openAuthModal } = useAuth();
// user is null when nobody is logged in.
export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth must be used inside <AuthProvider>');
  return auth;
}

// For buttons that need a login (vote, join, comment, save...):
//   const requireLogin = useRequireLogin();
//   <button onClick={() => requireLogin(() => vote(1))}>
// Logged in → runs the action. Logged out → opens the Log In popup instead.
export function useRequireLogin() {
  const { user, openAuthModal } = useAuth();
  return (action) => (user ? action() : openAuthModal('login'));
}
