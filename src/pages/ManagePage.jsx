import { useCallback, useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { useLocation, useNavigate, useParams } from 'react-router';
import EventForm from '../components/EventForm.jsx';
import { Alert, CopyField, useTitle } from '../components/ui.jsx';
import { api, downloadFile, fmtDate, guestPath, hashParams, managePath, siteUrl } from '../lib/api.js';
import { STATUS_LABEL as LABEL } from '../lib/labels.js';
import { useEventBrand } from '../lib/brand.jsx';

const TD = 'border-b border-line px-2 py-2.5 align-top';

export default function ManagePage() {
  const { id } = useParams();
  const { hash } = useLocation();
  const navigate = useNavigate();
  const key = hashParams(hash).get('key') || '';
  const [isNew] = useState(() => hashParams(hash).get('new') === '1');
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('');
  useTitle(data ? `${data.event.title} | Organizer` : 'Organizer dashboard');
  useEventBrand(data?.event.brandId);

  const auth = useMemo(() => ({ 'X-Admin-Key': key }), [key]);
  const guestUrl = siteUrl(guestPath(id));
  const adminUrl = siteUrl(managePath(id), `key=${encodeURIComponent(key)}`);

  // Drop "&new=1" from the address so a bookmark is just the organizer link
  useEffect(() => {
    if (isNew) navigate(`${managePath(id)}#key=${encodeURIComponent(key)}`, { replace: true });
  }, [isNew, id, key, navigate]);

  const load = useCallback(async () => {
    const d = await api(`/api/events/${id}/admin`, { headers: auth });
    setData(d);
  }, [id, key, auth]);

  useEffect(() => {
    load().catch(err => setLoadError(err.message === 'Invalid organizer key'
      ? 'This organizer link is missing its key. Open the full link you saved when you created the event.'
      : err.message));
    // Keep the list fresh while the dashboard is open
    const timer = setInterval(() => { if (!document.hidden) load().catch(() => {}); }, 20000);
    return () => clearInterval(timer);
  }, [load]);

  const rows = useMemo(() => {
    if (!data) return [];
    const needle = q.trim().toLowerCase();
    return data.rsvps.filter(r =>
      (!filter || (filter === 'walkin' ? r.walkIn : r.status === filter)) &&
      (!needle || [r.name, r.email, r.phone].some(v => (v || '').toLowerCase().includes(needle))));
  }, [data, q, filter]);

  async function setCheckedIn(r, checkedIn) {
    try {
      await api(`/api/events/${id}/rsvps/${r.id}`, { method: 'PATCH', body: { checkedIn }, headers: auth });
      await load();
    } catch (err) { window.alert(err.message); }
  }

  async function removeGuest(r) {
    if (!window.confirm(`Remove ${r.name} from the guest list?`)) return;
    try {
      await api(`/api/events/${id}/rsvps/${r.id}`, { method: 'DELETE', headers: auth });
      await load();
    } catch (err) { window.alert(err.message); }
  }

  async function saveEvent(body) {
    await api(`/api/events/${id}`, { method: 'PUT', body, headers: auth });
    await load();
    return 'Event updated.';
  }

  async function deleteEvent() {
    if (!window.confirm('Delete this event and all its RSVPs? This cannot be undone.')) return;
    try {
      await api(`/api/events/${id}`, { method: 'DELETE', headers: auth });
      navigate('/');
    } catch (err) { window.alert(err.message); }
  }

  if (loadError) return <Alert alert={{ kind: 'error', msg: loadError }} />;
  if (!data) return <p className="text-muted">Loading…</p>;

  const { event: ev, stats: s } = data;
  const shareMsg = `You are invited to ${ev.title} on ${fmtDate(ev.startsAt)}. Please confirm your attendance here: ${guestUrl}`;

  return (
    <main className="flex flex-col gap-4">
      <div>
        <p className="text-sm text-muted">Organizer dashboard</p>
        <h1>{ev.title}</h1>
        <p className="text-muted">{fmtDate(ev.startsAt)}{ev.location && ` · ${ev.location}`}</p>
      </div>

      {isNew && (
        <div className="alert alert-info">
          Your event has been created. Copy the <strong>guest link</strong> below and send it to your invitees.
          Please bookmark this page; its address is your private organizer link.
        </div>
      )}

      <div className="card">
        <h2>Invite guests</h2>
        <CopyField value={guestUrl} label="Guest link" primary />
        <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
          <a className="btn btn-sm" href={guestUrl} target="_blank" rel="noopener">Preview guest page</a>
          <a className="btn btn-sm" href={`sms:?&body=${encodeURIComponent(shareMsg)}`}>Send by SMS</a>
        </div>
        <InviteQr id={id} ev={ev} url={guestUrl} />
        <details className="mt-3.5">
          <summary className="cursor-pointer text-sm text-muted">Organizer link (keep private)</summary>
          <div className="mt-2"><CopyField value={adminUrl} label="Organizer link" /></div>
        </details>
      </div>

      <VenueCheckIn id={id} ev={ev} />

      {/* 2 per row on phones, 3 on tablets, all 6 in one row on wider screens */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Stat value={s.headcount + (ev.capacity ? ` / ${ev.capacity}` : '')} label="Expected attendees" />
        <Stat value={s.yes} label={LABEL.yes} />
        <Stat value={s.maybe} label={LABEL.maybe} />
        <Stat value={s.no} label={LABEL.no} />
        <Stat value={s.checked_in} label="Checked in" />
        <Stat value={s.walk_ins ?? 0} label="Walk-ins" />
      </div>

      <div className="card">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
          <h2 className="m-0">Guest list</h2>
          <div className="flex flex-wrap items-center gap-2.5">
            <button className="btn btn-sm" type="button" onClick={() => downloadFile(`/api/events/${id}/rsvps.csv`, `guests-${id}.csv`, auth).catch(err => window.alert(err.message))}>Export CSV</button>
            <button className="btn btn-sm" type="button" onClick={() => load().catch(err => window.alert(err.message))}>Refresh</button>
          </div>
        </div>
        <div className="mb-3 flex flex-wrap items-center gap-2.5">
          <input className="min-w-45 flex-1" type="search" placeholder="Search name, email, phone…" aria-label="Search guests" value={q} onChange={e => setQ(e.target.value)} />
          <select className="w-auto!" aria-label="Filter by response" value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="">All responses</option>
            <option value="yes">{LABEL.yes}</option>
            <option value="maybe">{LABEL.maybe}</option>
            <option value="no">{LABEL.no}</option>
            <option value="walkin">Walk-ins ({data.rsvps.filter(r => r.walkIn).length})</option>
          </select>
        </div>
        {/* Phones: one card per guest, so every detail and button shows without scrolling sideways */}
        <ul className="m-0 grid list-none gap-3 p-0 md:hidden">
          {rows.map(r => (
            <li key={r.id} className="rounded-2xl border border-line p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <strong className="wrap-break-word">{r.name}</strong>
                  {r.walkIn && <span className="pill ml-2 bg-accent/12 text-accent">Walk-in</span>}
                  <div className="text-sm break-all text-muted">{r.email}</div>
                  {r.phone && <div className="text-sm text-muted">{r.phone}</div>}
                </div>
                <span className={`pill pill-${r.status} flex-none`}>{LABEL[r.status]}</span>
              </div>
              <p className="mt-2 mb-0 text-sm text-muted">
                Party size: {r.status === 'yes' ? (r.guests ? `1 + ${r.guests}` : '1') : '—'}
              </p>
              {r.note && <p className="mt-1 mb-0 text-sm whitespace-pre-wrap text-muted">{r.note}</p>}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                {r.status === 'yes' ? (
                  <label className="m-0 flex items-center gap-2 text-sm font-medium">
                    <input type="checkbox" className="size-5 accent-accent" checked={!!r.checkedIn} onChange={e => setCheckedIn(r, e.target.checked)} />
                    {r.checkedIn ? `Checked in${r.checkedInAt ? ` at ${fmtClock(r.checkedInAt)}` : ''}` : 'Check in'}
                  </label>
                ) : <span />}
                <button className="btn btn-sm btn-danger" type="button" onClick={() => removeGuest(r)}>Remove</button>
              </div>
            </li>
          ))}
        </ul>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full border-collapse text-[.92rem]">
            <thead>
              <tr className="text-left text-xs tracking-wide text-muted uppercase [&>th]:border-b [&>th]:border-line [&>th]:px-2 [&>th]:py-2.5">
                <th>Checked in</th><th>Guest</th><th>Response</th><th>Party size</th><th>Message</th><th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.id}>
                  <td className={TD}>
                    {r.status === 'yes' && (
                      <input type="checkbox" className="size-4 accent-accent" aria-label={`Check in ${r.name}`}
                        checked={!!r.checkedIn} onChange={e => setCheckedIn(r, e.target.checked)} />
                    )}
                    {r.checkedIn && r.checkedInAt && (
                      <div className="mt-1 text-xs whitespace-nowrap text-muted">{fmtClock(r.checkedInAt)}</div>
                    )}
                  </td>
                  <td className={TD}>
                    <strong>{r.name}</strong>
                    {r.walkIn && <span className="pill ml-2 bg-accent/12 text-accent">Walk-in</span>}
                    <div className="text-sm text-muted">{r.email}</div>
                    {r.phone && <div className="text-sm text-muted">{r.phone}</div>}
                  </td>
                  <td className={TD}><span className={`pill pill-${r.status}`}>{LABEL[r.status]}</span></td>
                  <td className={TD}>{r.status === 'yes' ? (r.guests ? `1 + ${r.guests}` : '1') : '—'}</td>
                  <td className={`${TD} max-w-55 whitespace-pre-wrap text-muted`}>{r.note}</td>
                  <td className={TD}>
                    <button className="btn btn-sm btn-danger" type="button" onClick={() => removeGuest(r)}>Remove</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {data.rsvps.length === 0 && <p className="mt-3 text-sm text-muted">No responses yet. Send the guest link to start receiving RSVPs.</p>}
      </div>

      <details className="card">
        <summary className="cursor-pointer"><strong>Edit event details</strong></summary>
        <EventForm className="mt-4" initial={ev} submitLabel="Save changes" onSubmit={saveEvent} />
      </details>

      <div className="card">
        <h2>Danger zone</h2>
        <p className="mb-3.5 text-sm text-muted">Deleting the event removes it and every RSVP permanently.</p>
        <button className="btn btn-danger" type="button" onClick={deleteEvent}>Delete event</button>
      </div>
    </main>
  );
}

const fmtClock = iso => new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
const fmtWhen = iso => new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

// QR code image (PNG data URL) for a link
function useQr(url) {
  const [qr, setQr] = useState('');
  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(url, { width: 640, margin: 2, errorCorrectionLevel: 'M' })
      .then(d => { if (!cancelled) setQr(d); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [url]);
  return qr;
}

// Full-screen QR code with the event name, for a projector or a screen at the venue. Esc closes it.
function QrScreen({ title, qr, caption, onClose }) {
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label={caption}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-deep p-6 text-center text-white">
      <h2 className="m-0 max-w-2xl text-3xl text-balance text-white sm:text-4xl">{title}</h2>
      <div className="w-full max-w-[min(70vh,32rem)] rounded-3xl bg-white p-4 shadow-2xl">
        <img src={qr} alt={caption} className="block w-full" />
      </div>
      <p className="m-0 text-xl font-semibold text-sun">{caption}</p>
      <button className="btn" type="button" onClick={onClose}>Close</button>
    </div>
  );
}

// QR code of the guest link, for posters, printed invitations and slides.
// Scanning it opens the invitation page, the same as the link.
function InviteQr({ id, ev, url }) {
  const qr = useQr(url);
  const [big, setBig] = useState(false);
  return (
    <div className="mt-5 flex flex-col gap-4 border-t border-line pt-5 sm:flex-row sm:items-center">
      <div className="size-32 flex-none overflow-hidden rounded-xl border border-line bg-white p-1">
        {qr && <img src={qr} alt="Invitation QR code" className="size-full" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="mt-0 mb-1 font-semibold">Invitation QR code</p>
        <p className="mt-0 text-sm text-muted">
          Guests scan this code with their phone camera to open the invitation. Add it to posters, printed invitations, or presentation slides.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2.5">
          <button className="btn btn-sm" type="button" onClick={() => setBig(true)} disabled={!qr}>Show on screen</button>
          <a className="btn btn-sm" href={qr || undefined} download={`invite-qr-${id}.png`}>Download QR (PNG)</a>
        </div>
      </div>
      {big && <QrScreen title={ev.title} qr={qr} caption="Scan with your phone camera to open the invitation" onClose={() => setBig(false)} />}
    </div>
  );
}

// One fixed QR code per event. Print it or show it on a screen at the venue entrance;
// guests scan it with their phone camera to confirm they arrived.
function VenueCheckIn({ id, ev }) {
  const [big, setBig] = useState(false);
  const url = `${window.location.origin}/event/${id}/checkin?c=${encodeURIComponent(ev.checkinCode || '')}`;
  const qr = useQr(url);

  if (!ev.checkinCode) return null;

  return (
    <div className="card">
      <h2>Venue check-in</h2>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <div className="size-44 flex-none overflow-hidden rounded-xl border border-line bg-white p-1">
          {qr && <img src={qr} alt="Check-in QR code" className="size-full" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="mt-0 text-muted">
            Print this QR code or show it on a screen at the entrance. Guests scan it with their phone camera,
            confirm their name or email, and appear as checked in on the guest list below. The code stays the same for this event.
          </p>
          <p className="text-sm text-muted">
            Walk-ins without a response can register with the same code. They are added as attending and checked in,
            even when the event is full or responses are closed, and are marked "Walk-in" on the guest list.
          </p>
          {ev.checkin && (
            <p className="text-sm">
              Guests can check in from <strong>{fmtWhen(ev.checkin.opensAt)}</strong> to <strong>{fmtWhen(ev.checkin.closesAt)}</strong>.
            </p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2.5">
            <button className="btn btn-sm" type="button" onClick={() => setBig(true)} disabled={!qr}>Show on screen</button>
            <a className="btn btn-sm" href={qr || undefined} download={`checkin-qr-${id}.png`}>Download QR (PNG)</a>
          </div>
          <details className="mt-3.5">
            <summary className="cursor-pointer text-sm text-muted">Check-in link</summary>
            <div className="mt-2"><CopyField value={url} label="Check-in link" /></div>
          </details>
        </div>
      </div>

      {big && <QrScreen title={ev.title} qr={qr} caption="Scan with your phone camera to check in or register" onClose={() => setBig(false)} />}
    </div>
  );
}

function Stat({ value, label }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-3.5">
      <b className="block text-[1.7rem] leading-tight">{value}</b>
      <span className="text-sm text-muted">{label}</span>
    </div>
  );
}
