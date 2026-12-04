import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import Brand from '../components/Brand.jsx';
import { useTitle } from '../components/ui.jsx';
import { api, loadMyRsvp } from '../lib/api.js';
import { PHONE_HINT, PHONE_PATTERN } from '../lib/labels.js';
import { useEventBrand } from '../lib/brand.jsx';

const fmtTime = iso => new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
const fmtWhen = iso => new Date(iso).toLocaleString(undefined, { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const firstName = s => (s || '').trim().split(/\s+/)[0];

// Opened by scanning the QR code at the venue: /event/:id/checkin?c=<check-in code>.
// Guests confirm they arrived, either as the guest saved on this phone or with the email they used to respond.
export default function CheckInPage() {
  const { id } = useParams();
  const [search] = useSearchParams();
  const code = search.get('c') || '';
  const [ev, setEv] = useState(null);
  const [win, setWin] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [me, setMe] = useState(null); // RSVP saved on this device: { id, token, name }
  const [useEmail, setUseEmail] = useState(false);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [notFound, setNotFound] = useState(''); // email with no response: offer to register as a walk-in
  const [walkIn, setWalkIn] = useState(false); // showing the walk-in registration form
  useTitle(ev ? `Check in | ${ev.title}` : 'Event check-in');
  useEventBrand(ev?.brandId);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [event, w] = await Promise.all([
          api(`/api/events/${id}`),
          api(`/api/events/${id}/checkin?code=${encodeURIComponent(code)}`),
        ]);
        if (cancelled) return;
        setEv(event);
        setWin(w);
      } catch (err) {
        if (!cancelled) setLoadError(err.message === 'Event not found' ? 'This check-in link is not valid.' : err.message);
        return;
      }
      const saved = loadMyRsvp(id);
      if (!saved) return;
      try {
        const r = await api(`/api/events/${id}/rsvps/${saved.id}`, { headers: { 'X-Edit-Token': saved.token } });
        if (!cancelled && r.status !== 'no') setMe({ ...saved, name: r.name });
      } catch { /* saved response no longer exists: ask for the email */ }
    })();
    return () => { cancelled = true; };
  }, [id, code]);

  async function checkIn(body) {
    setBusy(true);
    setError('');
    try {
      setResult(await api(`/api/events/${id}/checkin`, { method: 'POST', body: { code, ...body } }));
    } catch (err) {
      if (err.status === 404 && body.email && !body.walkIn) setNotFound(body.email.trim());
      else setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="theme-guest relative min-h-screen overflow-hidden bg-deep px-5 py-8 text-white sm:py-14">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <span className="absolute -top-40 -right-32 size-112 rounded-full bg-lagoon/60 blur-3xl" />
        <span className="absolute -bottom-48 -left-32 size-96 rounded-full bg-sun/20 blur-3xl" />
      </div>

      <main className="relative mx-auto flex max-w-md flex-col gap-6">
        <Brand size="size-12" light />

        {!ev && !loadError && <p className="text-white/75">Loading…</p>}

        {loadError && <Card><h1 className="m-0 text-2xl">Check-in unavailable</h1><p className="mb-0 text-muted">{loadError}</p></Card>}

        {ev && (
          <>
            <div>
              <p className="m-0 text-white/75">Event check-in</p>
              <h1 className="mt-1 mb-0 text-3xl leading-tight font-bold text-balance text-white">{ev.title}</h1>
              <p className="mt-2 mb-0 font-semibold text-sun">
                {new Date(ev.startsAt).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}, {fmtTime(ev.startsAt)}
              </p>
            </div>

            {result ? (
              <Done result={result} />
            ) : !win.open ? (
              <Card>
                <h2 className="m-0 text-xl text-deep">{win.closesAt < new Date().toISOString() ? 'Check-in has closed' : 'Check-in is not open yet'}</h2>
                <p className="mb-0 text-muted">
                  {win.closesAt < new Date().toISOString()
                    ? 'This event has ended. Thank you for your interest.'
                    : `Check-in opens on ${fmtWhen(win.opensAt)}, 2 hours before the event starts.`}
                </p>
              </Card>
            ) : (
              <Card>
                {error && <div role="alert" className="alert alert-error mb-5 animate-rise">{error}</div>}

                {walkIn ? (
                  <WalkInForm
                    email={notFound} maxGuests={ev.maxPlusOnes ?? 0} busy={busy}
                    onSubmit={f => checkIn({ walkIn: true, ...f })}
                    onBack={() => { setWalkIn(false); setError(''); }}
                  />
                ) : notFound ? (
                  <>
                    <h2 className="m-0 text-xl text-deep">No response found</h2>
                    <p className="mt-1 mb-6 text-muted">
                      We could not find a response for <strong className="text-ink wrap-break-word">{notFound}</strong>.
                      If you did not respond to the invitation, you can register here as a walk-in.
                    </p>
                    <button type="button" onClick={() => setWalkIn(true)} className="cta-btn w-full">Register as a walk-in</button>
                    <button type="button" onClick={() => { setNotFound(''); setUseEmail(true); }} className="btn mt-3 w-full">Try another email</button>
                  </>
                ) : me && !useEmail ? (
                  <>
                    <h2 className="m-0 text-xl text-deep">Welcome, {firstName(me.name)}</h2>
                    <p className="mt-1 mb-6 text-muted">Confirm that you have arrived at the venue.</p>
                    <button type="button" disabled={busy} onClick={() => checkIn({ rsvpId: me.id, token: me.token })} className="cta-btn w-full">
                      {busy ? 'Checking in…' : `Check in as ${me.name}`}
                    </button>
                    <button type="button" onClick={() => setUseEmail(true)} className="mt-4 cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold text-accent underline">
                      Not you? Use a different email
                    </button>
                  </>
                ) : (
                  <form onSubmit={e => { e.preventDefault(); checkIn({ email }); }}>
                    <h2 className="m-0 text-xl text-deep">Confirm your arrival</h2>
                    <p className="mt-1 mb-5 text-muted">Enter the email address you used when you responded to the invitation.</p>
                    <label htmlFor="ci-email">Email address</label>
                    <input id="ci-email" type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} />
                    <button type="submit" disabled={busy} className="cta-btn mt-5 w-full">{busy ? 'Checking in…' : 'Check in'}</button>
                  </form>
                )}
              </Card>
            )}
          </>
        )}
      </main>
    </div>
  );
}

function Card({ children }) {
  return <div className="animate-rise rounded-3xl bg-surface p-6 text-ink shadow-2xl shadow-black/30 sm:p-8">{children}</div>;
}

// Registration at the venue for guests who did not respond to the invitation. Submitting also checks them in.
function WalkInForm({ email, maxGuests, busy, onSubmit, onBack }) {
  function submit(e) {
    e.preventDefault();
    const f = e.currentTarget.elements; // form.elements: form.name would be the form's own name
    onSubmit({ name: f.name.value, email: f.email.value, phone: f.phone.value, guests: Number(f.guests?.value || 0) });
  }
  return (
    <form onSubmit={submit}>
      <h2 className="m-0 text-xl text-deep">Walk-in registration</h2>
      <p className="mt-1 mb-5 text-muted">Enter your details to register and check in.</p>
      <div className="flex flex-col gap-4">
        <div>
          <label htmlFor="wi-name">Full name</label>
          <input id="wi-name" name="name" required maxLength={120} autoComplete="name" />
        </div>
        <div>
          <label htmlFor="wi-email">Email address</label>
          <input id="wi-email" name="email" type="email" required maxLength={200} autoComplete="email" defaultValue={email} />
        </div>
        <div>
          <label htmlFor="wi-phone">Mobile number</label>
          <input id="wi-phone" name="phone" type="tel" required maxLength={40} autoComplete="tel" pattern={PHONE_PATTERN} title={PHONE_HINT} />
        </div>
        {maxGuests > 0 && (
          <div>
            <label htmlFor="wi-guests">Guests with you</label>
            <select id="wi-guests" name="guests" defaultValue="0">
              {Array.from({ length: maxGuests + 1 }, (_, n) => (
                <option key={n} value={n}>{n === 0 ? 'None, just me' : n}</option>
              ))}
            </select>
          </div>
        )}
      </div>
      <button type="submit" disabled={busy} className="cta-btn mt-6 w-full">{busy ? 'Registering…' : 'Register and check in'}</button>
      <button type="button" onClick={onBack} className="mt-4 cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold text-accent underline">
        Back
      </button>
    </form>
  );
}

function Done({ result }) {
  const party = 1 + Number(result.guests || 0);
  return (
    <Card>
      <span
        aria-hidden="true"
        className={`grid size-16 animate-pop place-items-center rounded-full ${result.already ? 'bg-maybe-soft text-maybe' : 'bg-yes-soft text-yes'}`}
      >
        <svg viewBox="0 0 24 24" className="size-8 fill-none stroke-current stroke-[2.5]"><path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </span>
      <h2 role="status" className="mt-5 mb-0 text-2xl text-deep">
        {result.already ? `You already checked in, ${firstName(result.name)}` : `Welcome, ${firstName(result.name)}!`}
      </h2>
      <p className="mt-2 mb-0 text-muted">
        {result.already
          ? `Your arrival was recorded at ${fmtTime(result.checkedInAt)}. There is nothing else you need to do.`
          : result.walkIn ? 'You are registered and checked in. Enjoy the event.' : 'You are checked in. Enjoy the event.'}
      </p>
      <dl className="mt-6 mb-0 grid grid-cols-2 gap-4 rounded-2xl bg-bg p-4 text-sm">
        <div><dt className="text-muted">Name</dt><dd className="m-0 font-semibold wrap-break-word">{result.name}</dd></div>
        <div><dt className="text-muted">Party size</dt><dd className="m-0 font-semibold">{party === 1 ? '1 person' : `${party} people`}</dd></div>
        <div><dt className="text-muted">Checked in</dt><dd className="m-0 font-semibold">{fmtTime(result.checkedInAt)}</dd></div>
      </dl>
    </Card>
  );
}
