import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { setToken } from './api.js';
import { supabase } from './supabase.js';

// Staff sign-in through Supabase. Organizer pages (home, create, manage) need a signed-in staff member;
// guest pages (invitation, venue check-in) never do. There is no sign-up: accounts are added in Supabase.
const AuthContext = createContext(null);

const toUser = u => {
  const meta = u.user_metadata || {};
  return { id: u.id, email: u.email, name: meta.full_name || meta.name || '' };
};

export function AuthProvider({ children }) {
  // status: 'loading' | 'ready' | 'unconfigured'
  const [state, setState] = useState({ status: supabase ? 'loading' : 'unconfigured', user: null });

  useEffect(() => {
    if (!supabase) return undefined;
    const apply = session => {
      setToken(session?.access_token || '');
      setState({ status: 'ready', user: session ? toUser(session.user) : null });
    };
    supabase.auth.getSession().then(({ data }) => apply(data.session));
    // Also fires when Supabase refreshes the token, so API requests always carry a valid one
    const { data } = supabase.auth.onAuthStateChange((_event, session) => apply(session));
    // The backend rejected the token: sign out so the sign-in page shows
    const onRejected = () => supabase.auth.signOut();
    window.addEventListener('rsvp:signed-out', onRejected);
    return () => { data.subscription.unsubscribe(); window.removeEventListener('rsvp:signed-out', onRejected); };
  }, []);

  const login = useCallback(async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      throw new Error(/invalid login credentials/i.test(error.message)
        ? 'The email or password is incorrect.'
        : /email not confirmed/i.test(error.message)
          ? 'This account is not confirmed yet. Please contact your administrator.'
          : error.message);
    }
  }, []);

  const logout = useCallback(() => supabase?.auth.signOut(), []);

  const value = useMemo(() => ({ ...state, login, logout }), [state, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
