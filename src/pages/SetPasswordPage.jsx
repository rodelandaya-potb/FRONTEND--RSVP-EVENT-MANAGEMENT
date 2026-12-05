import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTitle } from '../components/ui.jsx';
import { useAuth } from '../lib/auth.jsx';
import { ALL_BRANDS, AuthShell, Card, ShowPassword, useSubmit } from './LoginPage.jsx';

// The invitation and password reset emails from Supabase open the website with the details after "#":
// "#access_token=…&type=invite" (or type=recovery), or "#error=…&error_description=…" when the link is bad.
function readLink() {
  const h = new URLSearchParams(window.location.hash.slice(1));
  if (h.get('error') || h.get('error_code')) return { problem: true };
  const token = h.get('access_token') || '';
  if (!token) return { missing: true };
  let email = '';
  let expired = false;
  try {
    // Only to greet the person and spot an old link; the server checks the token itself
    const claims = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    email = claims.email || '';
    expired = !!claims.exp && claims.exp * 1000 < Date.now();
  } catch { /* the server decides */ }
  return { token, email, invite: h.get('type') === 'invite', problem: expired };
}

// Sends any page opened from such an email (Supabase may return to the home page) to /set-password
export function useEmailLinkRedirect() {
  const navigate = useNavigate();
  useEffect(() => {
    const h = new URLSearchParams(window.location.hash.slice(1));
    const fromEmail = (h.get('access_token') && ['invite', 'recovery'].includes(h.get('type'))) || h.get('error_description');
    if (fromEmail && window.location.pathname !== '/set-password') {
      navigate(`/set-password${window.location.hash}`, { replace: true });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}

export default function SetPasswordPage() {
  const [link] = useState(readLink);
  useTitle(`${link.invite ? 'Set your password' : 'Choose a new password'} | ${ALL_BRANDS}`);

  // The token stays in memory only: take it out of the address bar and browser history
  useEffect(() => {
    if (window.location.hash) window.history.replaceState(window.history.state, '', window.location.pathname);
  }, []);

  return (
    <AuthShell>
      {link.token && !link.problem ? <PasswordForm link={link} /> : <BadLink missing={link.missing} />}
    </AuthShell>
  );
}

function PasswordForm({ link }) {
  const { setPassword } = useAuth();
  const navigate = useNavigate();
  const [show, setShow] = useState(false);
  const { busy, error, setError, submit } = useSubmit(async f => {
    const password = String(f.get('password') || '');
    if (password.length < 8) throw new Error('Use at least 8 characters for your password.');
    if (password !== f.get('confirm')) throw new Error('The two passwords do not match. Please type them again.');
    await setPassword(link.token, password);
    navigate('/', { replace: true });
  });

  return (
    <Card>
      <h1 className="m-0 text-2xl text-deep">{link.invite ? 'Set your password' : 'Choose a new password'}</h1>
      <p className="mt-1 mb-6 text-muted">
        {link.invite ? 'Welcome! Choose a password for your staff account' : 'Choose a new password for your staff account'}
        {link.email ? <>, <strong className="text-ink">{link.email}</strong>.</> : '.'}
        {' '}You will use it to sign in from now on.
      </p>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        {error && <div role="alert" className="alert alert-error animate-rise">{error}</div>}
        {/* Lets password managers save the new password under the right email */}
        <input type="email" name="username" autoComplete="username" value={link.email} readOnly hidden />
        <div>
          <label htmlFor="sp-password">New password</label>
          <input
            id="sp-password" name="password" type={show ? 'text' : 'password'} required minLength={8} maxLength={72}
            autoComplete="new-password" aria-describedby="sp-password-hint" onInput={() => error && setError('')}
          />
          <p className="hint" id="sp-password-hint">At least 8 characters.</p>
        </div>
        <div>
          <label htmlFor="sp-confirm">Type the password again</label>
          <input
            id="sp-confirm" name="confirm" type={show ? 'text' : 'password'} required maxLength={72}
            autoComplete="new-password" onInput={() => error && setError('')}
          />
          <ShowPassword show={show} onChange={setShow} />
        </div>
        <button type="submit" disabled={busy} className="cta-btn mt-1 w-full">{busy ? 'Saving…' : 'Save password'}</button>
      </form>
    </Card>
  );
}

function BadLink({ missing }) {
  return (
    <Card>
      <h1 className="m-0 text-2xl text-deep">{missing ? 'Open the link from your email' : 'This link no longer works'}</h1>
      <p className="mt-2 mb-6 text-muted">
        {missing
          ? 'To set a password, open the link in your invitation or password reset email.'
          : 'The link has expired or was already used. On the sign-in page, choose Forgot password to get a new link, or ask your administrator to send the invitation again.'}
      </p>
      <Link to="/" className="cta-btn block w-full text-center no-underline">Go to sign in</Link>
    </Card>
  );
}
