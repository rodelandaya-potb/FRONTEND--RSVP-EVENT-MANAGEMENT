import { useEffect, useRef, useState } from 'react';
import { useTitle } from '../components/ui.jsx';
import { useAuth } from '../lib/auth.jsx';
import { BRANDS } from '../lib/brands.js';
import { api } from '../lib/api.js';

// "Pinoy Online Travel Biz and Gladex Travel and Tours Corp."
const names = BRANDS.map(b => b.name);
export const ALL_BRANDS =names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];

// Shown in place of any organizer page until a staff member signs in.
// The address stays the same, so an organizer link opens its event right after signing in.
export default function LoginPage() {
  useTitle(`Sign in | ${ALL_BRANDS}`);
  const [forgot, setForgot] = useState(false);

  return (
    <AuthShell>
      {forgot ? <ForgotForm onBack={() => setForgot(false)} /> : <SignInForm onForgot={() => setForgot(true)} />}
    </AuthShell>
  );
}

// Dark page with the Group's brands above a card; also used by the Set your password page
export function AuthShell({ children }) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-deep px-5 py-8 text-white sm:py-14">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <span className="absolute -top-40 -right-32 size-112 rounded-full bg-lagoon/60 blur-3xl" />
        <span className="absolute -bottom-48 -left-32 size-96 rounded-full bg-sun/20 blur-3xl" />
      </div>

      <main className="relative mx-auto flex max-w-md flex-col gap-6">
        <GroupBrands />

        {children}
      </main>
    </div>
  );
}

export function Card({ children }) {
  return <div className="animate-rise rounded-3xl bg-surface p-6 text-ink shadow-2xl shadow-black/30 sm:p-8">{children}</div>;
}

export function useSubmit(action) {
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

function SignInForm({ onForgot }) {
  const { login } = useAuth();
  const [show, setShow] = useState(false);
  const formRef = useRef(null);
  // The fields stay locked until the person clicks into them, so the browser does not fill in a saved
  // email and password when the page opens. Saved logins are still offered once a field is focused.
  const [unlocked, setUnlocked] = useState(false);
  const { busy, error, setError, submit } = useSubmit(async f => {
    try {
      await login(f.get('email'), f.get('password'));
    } catch (err) {
      formRef.current.elements.password.value = ''; // retype the password after a failed sign-in
      throw err;
    }
  });

  // Coming back with the browser's Back button can restore an old page: start blank again
  useEffect(() => {
    const onShow = e => { if (e.persisted) { formRef.current?.reset(); setError(''); } };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, [setError]);

  const field = { readOnly: !unlocked, onFocus: () => setUnlocked(true), onInput: () => error && setError('') };

  return (
    <Card>
      <h1 className="m-0 text-2xl text-deep">Sign in</h1>
      <p className="mt-1 mb-6 text-muted">Use your staff account to create events and manage guest lists.</p>
      <form ref={formRef} onSubmit={submit} autoComplete="off" className="flex flex-col gap-4">
        {error && <div role="alert" className="alert alert-error animate-rise">{error}</div>}
        <div>
          <label htmlFor="li-email">Email address</label>
          <input id="li-email" name="email" type="email" required autoComplete="off" {...field} />
        </div>
        <div>
          <label htmlFor="li-password">Password</label>
          <input id="li-password" name="password" type={show ? 'text' : 'password'} required autoComplete="current-password" {...field} />
          <ShowPassword show={show} onChange={setShow} />
        </div>
        <button type="submit" disabled={busy} className="cta-btn mt-1 w-full">{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <button type="button" onClick={onForgot} className="mt-5 cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold text-accent underline">
        Forgot password?
      </button>
    </Card>
  );
}

// Emails a link to the Set your password page. The reply is the same whether or not the email has an account.
function ForgotForm({ onBack }) {
  const [sentTo, setSentTo] = useState('');
  const { busy, error, setError, submit } = useSubmit(async f => {
    const email = String(f.get('email') || '').trim();
    await api('/api/auth/forgot-password', { method: 'POST', body: { email } });
    setSentTo(email);
  });

  return (
    <Card>
      <h1 className="m-0 text-2xl text-deep">Reset your password</h1>
      {sentTo ? (
        <>
          <div role="status" className="alert alert-ok mt-5 animate-rise">
            If {sentTo} has a staff account, a link to choose a new password is on its way.
          </div>
          <p className="mt-4 mb-0 text-muted">Check your inbox and spam folder. The link works once and expires after a while.</p>
        </>
      ) : (
        <>
          <p className="mt-1 mb-6 text-muted">Enter your staff email address and we will send you a link to choose a new password.</p>
          <form onSubmit={submit} className="flex flex-col gap-4">
            {error && <div role="alert" className="alert alert-error animate-rise">{error}</div>}
            <div>
              <label htmlFor="fp-email">Email address</label>
              <input id="fp-email" name="email" type="email" required maxLength={200} autoComplete="email" onInput={() => error && setError('')} />
            </div>
            <button type="submit" disabled={busy} className="cta-btn mt-1 w-full">{busy ? 'Sending…' : 'Send reset link'}</button>
          </form>
        </>
      )}
      <button type="button" onClick={onBack} className="mt-5 cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold text-accent underline">
        Back to sign in
      </button>
    </Card>
  );
}

export function ShowPassword({ show, onChange }) {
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
