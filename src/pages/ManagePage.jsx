import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import EventForm from '../components/EventForm.jsx';
import { Alert, CopyField, useTitle } from '../components/ui.jsx';
import { api, apiUrl, fmtDate, forgetEvent, guestPath, hashParams, managePath, rememberEvent, siteUrl } from '../lib/api.js';

const LABEL = { yes: 'Going', maybe: 'Maybe', no: "Can't go" };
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
  useTitle(data ? `Manage · ${data.event.title}` : 'Manage event');

  const auth = useMemo(() => ({ 'X-Admin-Key': key }), [key]);
  const guestUrl = siteUrl(guestPath(id));
  const adminUrl = siteUrl(managePath(id), `key=${encodeURIComponent(key)}`);

  // Drop "&new=1" from the address so a bookmark is just the organizer link
  useEffect(() => {
    if (isNew) navigate(`${managePath(id)}#key=${encodeURIComponent(key)}`, { replace: true });
  }, [isNew, id, key, navigate]);

  const load = useCallback(async () => {
    const d = await api(`/api/events/${id}/admin`, { headers: auth });
    rememberEvent({ id, adminKey: key, title: d.event.title, startsAt: d.event.startsAt });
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
      (!filter || r.status === filter) &&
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
      forgetEvent(id);
      navigate('/');
    } catch (err) { window.alert(err.message); }
  }

  if (loadError) return <Alert alert={{ kind: 'error', msg: loadError }} />;
  if (!data) return <p className="text-muted">Loading…</p>;

  const { event: ev, stats: s } = data;
  const shareMsg = `You're invited to ${ev.title} on ${fmtDate(ev.startsAt)}! Please RSVP here: ${guestUrl}`;

  return (
    <main className="flex flex-col gap-4">
      <div>
        <p className="text-sm text-muted">Organizer dashboard</p>
        <h1>{ev.title}</h1>
        <p className="text-muted">{fmtDate(ev.startsAt)}{ev.location && ` · ${ev.location}`}</p>
      </div>

      {isNew && (
        <div className="alert alert-info">
          Your event is live! Copy the <strong>guest link</strong> below and send it to your guests.
          Bookmark this page — its link is your organizer key.
        </div>
      )}

      <div className="card">
        <h2>Share with guests</h2>
        <CopyField value={guestUrl} label="Guest link" primary />
        <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
          <a className="btn btn-sm" href={guestUrl} target="_blank" rel="noopener">Preview guest page</a>
          <a className="btn btn-sm" href={`sms:?&body=${encodeURIComponent(shareMsg)}`}>Share via Messenger/SMS…</a>
        </div>
        <details className="mt-3.5">
          <summary className="cursor-pointer text-sm text-muted">Organizer link (keep private)</summary>
          <div className="mt-2"><CopyField value={adminUrl} label="Organizer link" /></div>
        </details>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(130px,1fr))] gap-3">
        <Stat value={s.headcount + (ev.capacity ? ` / ${ev.capacity}` : '')} label="Total headcount" />
        <Stat value={s.yes} label="Going" />
        <Stat value={s.maybe} label="Maybe" />
        <Stat value={s.no} label="Can't go" />
        <Stat value={s.checked_in} label="Checked in" />
      </div>

      <div className="card">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
          <h2 className="m-0">Guest list</h2>
          <div className="flex flex-wrap items-center gap-2.5">
            <a className="btn btn-sm" href={apiUrl(`/api/events/${id}/rsvps.csv?key=${encodeURIComponent(key)}`)}>Export CSV</a>
            <button className="btn btn-sm" type="button" onClick={() => load().catch(err => window.alert(err.message))}>Refresh</button>
          </div>
        </div>
        <div className="mb-3 flex flex-wrap items-center gap-2.5">
          <input className="min-w-[180px] flex-1" type="search" placeholder="Search name, email, phone…" aria-label="Search guests" value={q} onChange={e => setQ(e.target.value)} />
          <select className="w-auto!" aria-label="Filter by answer" value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="">All answers</option>
            <option value="yes">Going</option>
            <option value="maybe">Maybe</option>
            <option value="no">Can't go</option>
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[.92rem]">
            <thead>
              <tr className="text-left text-xs tracking-wide text-muted uppercase [&>th]:border-b [&>th]:border-line [&>th]:px-2 [&>th]:py-2.5">
                <th>Checked in</th><th>Guest</th><th>Answer</th><th>Party</th><th>Note</th><th></th>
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
                  </td>
                  <td className={TD}>
                    <strong>{r.name}</strong>
                    <div className="text-sm text-muted">{r.email}</div>
                    {r.phone && <div className="text-sm text-muted">{r.phone}</div>}
                  </td>
                  <td className={TD}><span className={`pill pill-${r.status}`}>{LABEL[r.status]}</span></td>
                  <td className={TD}>{r.status === 'yes' ? (r.guests ? `1 + ${r.guests}` : '1') : '—'}</td>
                  <td className={`${TD} max-w-[220px] whitespace-pre-wrap text-muted`}>{r.note}</td>
                  <td className={TD}>
                    <button className="btn btn-sm btn-danger" type="button" onClick={() => removeGuest(r)}>Remove</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {data.rsvps.length === 0 && <p className="mt-3 text-sm text-muted">No RSVPs yet. Share the guest link to get started.</p>}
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

function Stat({ value, label }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-3.5">
      <b className="block text-[1.7rem] leading-tight">{value}</b>
      <span className="text-sm text-muted">{label}</span>
    </div>
  );
}
