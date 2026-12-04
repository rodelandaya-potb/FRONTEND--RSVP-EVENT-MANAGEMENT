import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Alert, CopyField, useTitle } from '../components/ui.jsx';
import { api, apiUrl, fmtDate, guestPath, hashParams, loadMyRsvp, saveMyRsvp, siteUrl } from '../lib/api.js';

const EMPTY = { status: '', name: '', email: '', phone: '', guests: '0', note: '' };
const DONE_LABEL = { yes: "You're going! 🎉", maybe: "Got it — you're a maybe.", no: 'Thanks for letting the host know.' };
const CHOICES = [
  { value: 'yes', label: 'Going', checked: 'peer-checked:border-yes peer-checked:bg-yes-soft peer-checked:text-yes' },
  { value: 'maybe', label: 'Maybe', checked: 'peer-checked:border-maybe peer-checked:bg-maybe-soft peer-checked:text-maybe' },
  { value: 'no', label: "Can't go", checked: 'peer-checked:border-no peer-checked:bg-no-soft peer-checked:text-no' },
];

export default function EventPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [ev, setEv] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [mine, setMine] = useState(null); // this browser's RSVP: { id, token }
  const [done, setDone] = useState(''); // success message; '' = show the form
  const [form, setForm] = useState(EMPTY);
  const [alert, setAlert] = useState(null);
  const [busy, setBusy] = useState(false);
  useTitle(ev ? `RSVP · ${ev.title}` : "You're invited");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let event;
      try {
        event = await api(`/api/events/${id}`);
      } catch (err) {
        if (!cancelled) setLoadError(err.message === 'Event not found' ? 'This event link is invalid or the event was removed.' : err.message);
        return;
      }
      if (cancelled) return;
      setEv(event);

      // Returning guest: private link (#r=…&t=…) or saved on this browser
      const h = hashParams(window.location.hash);
      const saved = h.get('r') && h.get('t') ? { id: h.get('r'), token: h.get('t') } : loadMyRsvp(id);
      if (!saved) return;
      try {
        const r = await api(`/api/events/${id}/rsvps/${saved.id}`, { headers: { 'X-Edit-Token': saved.token } });
        if (cancelled) return;
        saveMyRsvp(id, saved);
        setMine(saved);
        setForm({ status: r.status, name: r.name, email: r.email, phone: r.phone || '', guests: String(r.guests), note: r.note || '' });
        setDone(`You already replied. ${DONE_LABEL[r.status]}`);
      } catch {
        saveMyRsvp(id, null);
      }
    })();
    return () => { cancelled = true; };
  }, [id]);

  const set = (field, value) => setForm(f => ({
    ...f,
    [field]: value,
    ...(field === 'status' && value !== 'yes' ? { guests: '0' } : {}),
  }));
  const refresh = async () => setEv(await api(`/api/events/${id}`));

  async function submit(e) {
    e.preventDefault();
    setAlert(null);
    if (!form.status) return setAlert({ kind: 'error', msg: "Please choose Going, Maybe, or Can't go." });
    const body = { ...form, guests: Number(form.guests || 0) };
    setBusy(true);
    try {
      if (mine) {
        const r = await api(`/api/events/${id}/rsvps/${mine.id}`, { method: 'PUT', body, headers: { 'X-Edit-Token': mine.token } });
        setDone(`Updated. ${DONE_LABEL[r.status]}`);
      } else {
        const r = await api(`/api/events/${id}/rsvps`, { method: 'POST', body });
        const m = { id: r.id, token: r.editToken };
        saveMyRsvp(id, m);
        setMine(m);
        setDone(`RSVP sent. ${DONE_LABEL[r.status]}`);
      }
      await refresh();
    } catch (err) {
      setAlert({ kind: 'error', msg: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function withdraw() {
    if (!window.confirm('Withdraw your RSVP? The host will no longer see you on the guest list.')) return;
    try {
      await api(`/api/events/${id}/rsvps/${mine.id}`, { method: 'DELETE', headers: { 'X-Edit-Token': mine.token } });
      saveMyRsvp(id, null);
      setMine(null);
      setForm(EMPTY);
      navigate(guestPath(id), { replace: true }); // drop the private #r=…&t=… link
      setAlert({ kind: 'info', msg: 'Your RSVP was withdrawn.' });
      await refresh();
    } catch (err) {
      setAlert({ kind: 'error', msg: err.message });
    }
  }

  if (loadError) return <Alert alert={{ kind: 'error', msg: loadError }} />;
  if (!ev) return <p className="text-muted">Loading…</p>;

  const start = new Date(ev.startsAt);
  const spots = ev.spotsLeft == null ? '' : ev.spotsLeft > 0 ? `${ev.spotsLeft} of ${ev.capacity} spots left` : 'This event is full';

  return (
    <main className="flex flex-col gap-4">
      <article className="card">
        <div className="flex items-start gap-4">
          <div className="flex size-16 flex-none flex-col items-center justify-center rounded-xl bg-accent text-accent-ink">
            <span className="text-[.72rem] font-bold tracking-wider uppercase">{start.toLocaleString(undefined, { month: 'short' })}</span>
            <b className="text-2xl leading-none">{start.getDate()}</b>
          </div>
          <div>
            <h1>{ev.title}</h1>
            {ev.hostName && <div className="text-muted">Hosted by {ev.hostName}</div>}
          </div>
        </div>
        <dl className="mt-4 grid gap-2">
          <Meta icon="🗓️">{fmtDate(ev.startsAt)}{ev.endsAt && ` – ${fmtDate(ev.endsAt)}`}</Meta>
          {ev.location && <Meta icon="📍">{ev.location}</Meta>}
          {ev.deadline && <Meta icon="⏰">Please reply by {fmtDate(ev.deadline)}</Meta>}
          {spots && <Meta icon="🎟️">{spots}</Meta>}
        </dl>
        {ev.description && <p className="mt-4 whitespace-pre-wrap">{ev.description}</p>}
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <a className="btn btn-sm" href={apiUrl(`/api/events/${id}/ics`)}>Add to calendar</a>
          {ev.location && (
            <a className="btn btn-sm" target="_blank" rel="noopener" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ev.location)}`}>
              Open map
            </a>
          )}
        </div>
      </article>

      {done && mine && (
        <div className="card">
          <div className="alert alert-ok mb-3.5" role="status">{done}</div>
          <p className="mb-2">Need to change your answer later? Save this private link:</p>
          <CopyField value={siteUrl(guestPath(id), `r=${mine.id}&t=${mine.token}`)} label="Your edit link" />
          <div className="mt-3.5">
            <button className="btn" type="button" onClick={() => { setDone(''); setAlert(null); }}>Change my RSVP</button>
          </div>
        </div>
      )}

      {!done && !ev.closed && (
        <form className="card" noValidate onSubmit={submit}>
          <h2>{mine ? 'Update your RSVP' : 'Will you be there?'}</h2>
          <Alert alert={alert} className="mb-3.5" />
          <div className="flex flex-col gap-4">
            <fieldset className="m-0 border-0 p-0">
              <legend className="sr-only">Your answer</legend>
              <div className="grid grid-cols-3 gap-2.5">
                {CHOICES.map(c => (
                  <div key={c.value}>
                    <input
                      className="peer sr-only" type="radio" name="status" id={`s-${c.value}`} value={c.value}
                      checked={form.status === c.value} onChange={() => set('status', c.value)}
                    />
                    <label
                      htmlFor={`s-${c.value}`}
                      className={`m-0 cursor-pointer rounded-xl border-2 border-line bg-bg px-2 py-3.5 text-center font-bold peer-focus-visible:outline-2 peer-focus-visible:outline-accent ${c.checked}`}
                    >
                      {c.label}
                    </label>
                  </div>
                ))}
              </div>
            </fieldset>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label htmlFor="r-name">Full name</label>
                <input id="r-name" required maxLength={120} autoComplete="name" value={form.name} onChange={e => set('name', e.target.value)} />
              </div>
              <div>
                <label htmlFor="r-email">Email</label>
                <input id="r-email" type="email" required maxLength={200} autoComplete="email" value={form.email} onChange={e => set('email', e.target.value)} />
              </div>
              <div>
                <label htmlFor="r-phone">Mobile <span className="opt">(optional)</span></label>
                <input id="r-phone" type="tel" maxLength={40} autoComplete="tel" value={form.phone} onChange={e => set('phone', e.target.value)} />
              </div>
              {ev.maxPlusOnes > 0 && (
                <div>
                  <label htmlFor="r-guests">Plus-ones you're bringing</label>
                  <select id="r-guests" value={form.guests} disabled={form.status !== 'yes'} onChange={e => set('guests', e.target.value)}>
                    {Array.from({ length: ev.maxPlusOnes + 1 }, (_, i) => (
                      <option key={i} value={String(i)}>{i === 0 ? 'Just me' : `+${i}`}</option>
                    ))}
                  </select>
                </div>
              )}
              <div className="sm:col-span-2">
                <label htmlFor="r-note">Message to the host <span className="opt">(optional)</span></label>
                <textarea id="r-note" maxLength={1000} placeholder="Food allergies, song requests, greetings…" value={form.note} onChange={e => set('note', e.target.value)} />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button className="btn btn-primary" type="submit" disabled={busy}>{mine ? 'Save changes' : 'Send RSVP'}</button>
              {mine && <button className="btn btn-danger" type="button" onClick={withdraw}>Withdraw my RSVP</button>}
            </div>
          </div>
        </form>
      )}

      {ev.closed && (
        <div className="card">
          <strong>RSVPs are closed for this event.</strong>{' '}
          <span className="text-muted">Contact the host if you need to change your answer.</span>
        </div>
      )}
    </main>
  );
}

function Meta({ icon, children }) {
  return (
    <div className="flex gap-2.5">
      <dt className="min-w-[22px]">{icon}</dt>
      <dd className="m-0">{children}</dd>
    </div>
  );
}
