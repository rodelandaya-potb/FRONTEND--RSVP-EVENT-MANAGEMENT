import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import Brand from '../components/Brand.jsx';
import { useTitle } from '../components/ui.jsx';
import { api, loadMyRsvp } from '../lib/api.js';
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
      setError(err.message);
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

                {me && !useEmail ? (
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
          : 'You are checked in. Enjoy the event.'}
      </p>
      <dl className="mt-6 mb-0 grid grid-cols-2 gap-4 rounded-2xl bg-bg p-4 text-sm">
        <div><dt className="text-muted">Name</dt><dd className="m-0 font-semibold wrap-break-word">{result.name}</dd></div>
        <div><dt className="text-muted">Party size</dt><dd className="m-0 font-semibold">{party === 1 ? '1 person' : `${party} people`}</dd></div>
        <div><dt className="text-muted">Checked in</dt><dd className="m-0 font-semibold">{fmtTime(result.checkedInAt)}</dd></div>
      </dl>
    </Card>
  );
}
