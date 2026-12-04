import { createClient } from '@supabase/supabase-js';

// Staff sign in with Supabase Auth. Accounts are added in the Supabase dashboard
// (Authentication > Users > Add user). Set both values in .env (see .env.example).
const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Until real values are filled in, the sign-in page says that sign-in is not set up
export const supabase = /^https?:\/\//.test(url || '') && anonKey && !anonKey.startsWith('PALITAN') ? createClient(url, anonKey) : null;
