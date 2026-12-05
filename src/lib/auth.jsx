import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, setToken } from './api.js';

// Staff sign-in, handled by the backend (which uses Supabase). Organizer pages (home, create, manage)
// need a signed-in staff member; guest pages (invitation, venue check-in) never do.
// The session { accessToken, refreshToken, expiresAt, user } is kept on this device.
const AuthContext = createContext(null);
const STORE = 'rsvp.session';

function loadSession() {
  try { return JSON.parse(localStorage.getItem(STORE)); } catch { return null; }
}
function saveSession(s) {
  try { s ? localStorage.setItem(STORE, JSON.stringify(s)) : localStorage.removeItem(STORE); } catch { /* storage unavailable */ }
  setToken(s?.accessToken || '');
}

export function AuthProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', user: null });
  const timer = useRef(null);

  const signOutLocally = useCallback(() => {
    clearTimeout(timer.current);
    saveSession(null);
    setState({ status: 'ready', user: null });
  }, []);

  // Keeps the session and renews the access token a minute before it expires
  const keep = useCallback(function keepSession(s) {
    saveSession(s);
    setState({ status: 'ready', user: s.user });
    clearTimeout(timer.current);
    const wait = Math.max(5000, new Date(s.expiresAt).getTime() - Date.now() - 60e3);
    timer.current = setTimeout(async () => {
      try {
        keepSession(await api('/api/auth/refresh', { method: 'POST', body: { refreshToken: s.refreshToken } }));
      } catch (err) {
        if (/sign in/i.test(err.message)) signOutLocally();
      }
    }, wait);
  }, [signOutLocally]);

  useEffect(() => {
    const s = loadSession();
    if (!s?.refreshToken) { setState({ status: 'ready', user: null }); return undefined; }
    (async () => {
      try {
        // Fresh tokens on every visit; also confirms the account still exists
        keep(await api('/api/auth/refresh', { method: 'POST', body: { refreshToken: s.refreshToken } }));
      } catch (err) {
        if (/sign in/i.test(err.message)) signOutLocally();
        else keep(s); // server unreachable: keep the saved sign-in and try again later
      }
    })();
    // The backend rejected the token on some request: show the sign-in page
    window.addEventListener('rsvp:signed-out', signOutLocally);
    return () => { clearTimeout(timer.current); window.removeEventListener('rsvp:signed-out', signOutLocally); };
  }, [keep, signOutLocally]);

  const login = useCallback(async (email, password) => {
    keep(await api('/api/auth/login', { method: 'POST', body: { email, password } }));
  }, [keep]);

  // linkToken comes from the invitation or password reset email; the new password also signs the person in
  const setPassword = useCallback(async (linkToken, password) => {
    keep(await api('/api/auth/set-password', { method: 'POST', body: { password }, headers: { Authorization: `Bearer ${linkToken}` } }));
  }, [keep]);

  const logout = useCallback(async () => {
    try { await api('/api/auth/logout', { method: 'POST' }); } catch { /* signed out on this device anyway */ }
    signOutLocally();
  }, [signOutLocally]);

  const value = useMemo(() => ({ ...state, login, logout, setPassword }), [state, login, logout, setPassword]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
