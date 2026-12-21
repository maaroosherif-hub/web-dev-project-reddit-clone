import { useEffect, useState } from 'react';
import { AuthContext } from './authContext.js';
import {
  getMe,
  getToken,
  setToken,
  readToken,
  login as loginRequest,
  signup as signupRequest,
  resetPassword as resetPasswordRequest,
} from '../api/api.js';
import { AuthModal } from '../components/AuthModal/AuthModal.jsx';

// setTimeout can't wait longer than about 24.8 days (the biggest 32-bit number of ms).
const MAX_TIMER_MS = 2 ** 31 - 1;
const EXPIRED_NOTICE = 'Your session expired. Please log in again.';

// Wraps the whole app (main.jsx). Keeps who is logged in, and the Log In / Sign Up popup.
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // true while we ask the server who the saved token belongs to.
  // No saved token → nothing to ask → not loading.
  const [isLoading, setIsLoading] = useState(() => Boolean(getToken()));
  // Which popup is open: null (none) | 'login' | 'signup'
  const [modalView, setModalView] = useState(null);
  // A short note at the top of the Log In popup, e.g. "Your session expired..."
  const [modalNotice, setModalNotice] = useState('');

  // 1) The page loads with a saved token → ask the server who it is.
  useEffect(() => {
    if (!getToken()) return;
    let ignore = false;

    getMe()
      .then((data) => {
        if (!ignore) setUser(data.user);
      })
      // A 401 already removed the token (api.js). Any other error (server down):
      // stay logged out for now, the token is kept for the next visit.
      .catch(() => {})
      .finally(() => {
        if (!ignore) setIsLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  // 2) A request got a 401 → api.js removed the token and fired 'auth:expired'.
  useEffect(() => {
    function handleExpired() {
      if (!user) return; // nobody was logged in (e.g. an old token on page load): nothing to say
      setUser(null);
      setModalNotice(EXPIRED_NOTICE);
      setModalView('login');
    }
    window.addEventListener('auth:expired', handleExpired);
    return () => window.removeEventListener('auth:expired', handleExpired);
  }, [user]);

  // 3) Log out by itself when the token's time is up (exp inside the token).
  useEffect(() => {
    if (!user) return;
    const payload = readToken(getToken());
    if (!payload?.exp) return;

    const msLeft = payload.exp * 1000 - Date.now(); // exp is in seconds, Date.now() in ms
    if (msLeft > MAX_TIMER_MS) return; // too far away for a timer; the 401 check covers it

    const timer = setTimeout(() => {
      setToken('');
      setUser(null);
      setModalNotice(EXPIRED_NOTICE);
      setModalView('login');
    }, Math.max(msLeft, 0));
    // A new user or a log out cancels the old timer.
    return () => clearTimeout(timer);
  }, [user]);

  // 4) Logged in or out in ANOTHER tab → do the same here.
  //    The 'storage' event fires when another tab changes localStorage.
  useEffect(() => {
    function handleStorage(event) {
      if (event.key !== 'token') return;
      if (!event.newValue) {
        setUser(null);
      } else {
        getMe()
          .then((data) => setUser(data.user))
          .catch(() => setUser(null));
      }
    }
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  async function login(emailOrUsername, password) {
    const data = await loginRequest(emailOrUsername, password); // throws on a wrong password
    setToken(data.token);
    setUser(data.user);
    setModalView(null); // close the popup
    return data.user;
  }

  async function signup(username, email, password) {
    const data = await signupRequest(username, email, password);
    setToken(data.token);
    setUser(data.user);
    setModalView(null);
    return data.user;
  }

  // Forgot password, step 2 (ResetPasswordPage): set the new password, and
  // the server logs you in at the same time (it answers { token, user }).
  async function resetPassword(code, newPassword) {
    const data = await resetPasswordRequest(code, newPassword);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }

  function logout() {
    setToken('');
    setUser(null);
  }

  // view: 'login' | 'signup' | 'forgot'
  function openAuthModal(view = 'login') {
    setModalNotice('');
    setModalView(view);
  }

  // Everything a component can get from useAuth().
  const value = {
    user,
    isLoading,
    login,
    signup,
    resetPassword,
    logout,
    updateUser: setUser, // after editing the profile, so the navbar shows the new picture
    openAuthModal,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
      <AuthModal
        view={modalView}
        notice={modalNotice}
        onClose={() => setModalView(null)}
        onSwitch={openAuthModal}
      />
    </AuthContext.Provider>
  );
}
