import { useState } from 'react';
import { useTitle } from '../components/ui.jsx';
import { useAuth } from '../lib/auth.jsx';
import { BRANDS } from '../lib/brands.js';

// "Pinoy Online Travel Biz and Gladex Travel and Tours Corp."
const names = BRANDS.map(b => b.name);
const ALL_BRANDS = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];

// Shown in place of any organizer page until a staff member signs in.
// The address stays the same, so an organizer link opens its event right after signing in.
export default function LoginPage() {
  const auth = useAuth();
  useTitle(`Sign in | ${ALL_BRANDS}`);

  return (
    <div className="relative min-h-screen overflow-hidden bg-deep px-5 py-8 text-white sm:py-14">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <span className="absolute -top-40 -right-32 size-112 rounded-full bg-lagoon/60 blur-3xl" />
        <span className="absolute -bottom-48 -left-32 size-96 rounded-full bg-sun/20 blur-3xl" />
      </div>

      <main className="relative mx-auto flex max-w-md flex-col gap-6">
        <GroupBrands />

        {auth.status === 'unconfigured' ? (
          <Card>
            <h1 className="m-0 text-2xl text-deep">Sign-in is not set up yet</h1>
            <p className="mb-0 text-muted">
              Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to the frontend .env file, then restart the app.
            </p>
          </Card>
        ) : (
          <SignInForm />
        )}
      </main>
    </div>
  );
}

function Card({ children }) {
  return <div className="animate-rise rounded-3xl bg-surface p-6 text-ink shadow-2xl shadow-black/30 sm:p-8">{children}</div>;
}

function useSubmit(action) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await action(new FormData(e.currentTarget));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  return { busy, error, setError, submit };
}

function SignInForm() {
  const { login } = useAuth();
  const [show, setShow] = useState(false);
  const { busy, error, submit } = useSubmit(f => login(f.get('email'), f.get('password')));

  return (
    <Card>
      <h1 className="m-0 text-2xl text-deep">Sign in</h1>
      <p className="mt-1 mb-6 text-muted">Use your staff account to create events and manage guest lists.</p>
      <form onSubmit={submit} className="flex flex-col gap-4">
        {error && <div role="alert" className="alert alert-error animate-rise">{error}</div>}
        <div>
          <label htmlFor="li-email">Email address</label>
          <input id="li-email" name="email" type="email" required autoComplete="username" autoFocus />
        </div>
        <div>
          <label htmlFor="li-password">Password</label>
          <input id="li-password" name="password" type={show ? 'text' : 'password'} required autoComplete="current-password" />
          <ShowPassword show={show} onChange={setShow} />
        </div>
        <button type="submit" disabled={busy} className="cta-btn mt-1 w-full">{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <p className="mt-5 mb-0 text-sm text-muted">Forgot your password? Please contact your administrator.</p>
    </Card>
  );
}

function ShowPassword({ show, onChange }) {
  return (
    <label className="mt-2 mb-0 flex w-fit cursor-pointer items-center gap-2 text-sm font-normal text-muted">
      <input type="checkbox" className="size-4 accent-accent" checked={show} onChange={e => onChange(e.target.checked)} />
      Show password
    </label>
  );
}

// Staff of every company brand in the Group sign in here, so all brand logos are shown.
function GroupBrands() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        {BRANDS.map(b => (
          <span key={b.id} className="block size-14 flex-none overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-black/5">
            <img src={b.logo} alt={b.name} className="size-full object-contain" style={{ transform: `scale(${b.logoZoom ?? 1})` }} />
          </span>
        ))}
      </div>
      <div className="leading-tight">
        <span className="block font-bold text-balance text-white">{ALL_BRANDS}</span>
        <span className="mt-1 block text-sm text-white/70">Events of the Pinoy Online Travel Biz Group</span>
      </div>
    </div>
  );
}
