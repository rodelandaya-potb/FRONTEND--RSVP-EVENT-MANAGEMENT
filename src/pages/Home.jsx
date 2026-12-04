import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import EventForm from '../components/EventForm.jsx';
import { useTitle } from '../components/ui.jsx';
import { api, fmtDate, managePath, myEvents, rememberEvent } from '../lib/api.js';

export default function Home() {
  useTitle('RSVP Event Manager');
  const navigate = useNavigate();
  const [mine] = useState(myEvents);

  async function create(data) {
    const { id, adminKey } = await api('/api/events', { method: 'POST', body: data });
    rememberEvent({ id, adminKey, title: data.title, startsAt: data.startsAt });
    navigate(`${managePath(id)}#key=${encodeURIComponent(adminKey)}&new=1`);
  }

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h1>Plan the event. We'll track the guests.</h1>
        <p className="text-muted">Create an event, share one link, and see who's coming — no sign-up needed.</p>
      </div>

      <div className="card">
        <h2>Your events</h2>
        {mine.length > 0 ? (
          <ul className="grid gap-2.5">
            {mine.map(e => (
              <li key={e.id}>
                <Link
                  to={`${managePath(e.id)}#key=${encodeURIComponent(e.adminKey)}`}
                  className="flex justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3.5 text-ink no-underline hover:border-accent"
                >
                  <strong>{e.title}</strong>
                  <span className="shrink-0 text-sm text-muted">
                    {fmtDate(e.startsAt, { weekday: undefined, hour: undefined, minute: undefined })}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">Events you create on this browser will show up here.</p>
        )}
      </div>

      <div className="card">
        <h2>Create an event</h2>
        <EventForm submitLabel="Create event" onSubmit={create} />
      </div>
    </section>
  );
}
