import { useState } from 'react';
import { toLocalInput, fromLocalInput } from '../lib/api.js';
import { Alert } from './ui.jsx';

function readForm(form) {
  return {
    title: form.title.value,
    startsAt: fromLocalInput(form.startsAt.value),
    endsAt: fromLocalInput(form.endsAt.value),
    location: form.location.value,
    hostName: form.hostName.value,
    deadline: fromLocalInput(form.deadline.value),
    capacity: form.capacity.value === '' ? null : Number(form.capacity.value),
    maxPlusOnes: form.maxPlusOnes.value === '' ? 0 : Number(form.maxPlusOnes.value),
    description: form.description.value,
  };
}

const Opt = ({ children }) => <span className="opt">{children}</span>;

// Create/edit event form, shared by the home and manage pages.
// onSubmit(data) may return a success message; a thrown error is shown in the form.
export default function EventForm({ initial = {}, submitLabel, onSubmit, className = '' }) {
  const [alert, setAlert] = useState(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setAlert(null);
    try {
      const msg = await onSubmit(readForm(e.currentTarget));
      if (msg) setAlert({ kind: 'ok', msg });
    } catch (err) {
      setAlert({ kind: 'error', msg: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={className} onSubmit={handleSubmit}>
      <Alert alert={alert} className="mb-3.5" />
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="f-title">Event name</label>
          <input id="f-title" name="title" required maxLength={120} placeholder="e.g. Lola's 80th Birthday" defaultValue={initial.title || ''} />
        </div>
        <div>
          <label htmlFor="f-start">Starts</label>
          <input id="f-start" name="startsAt" type="datetime-local" required defaultValue={toLocalInput(initial.startsAt)} />
        </div>
        <div>
          <label htmlFor="f-end">Ends <Opt>(optional)</Opt></label>
          <input id="f-end" name="endsAt" type="datetime-local" defaultValue={toLocalInput(initial.endsAt)} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="f-loc">Location</label>
          <input id="f-loc" name="location" maxLength={300} placeholder="Venue name and address" defaultValue={initial.location || ''} />
        </div>
        <div>
          <label htmlFor="f-host">Hosted by <Opt>(optional)</Opt></label>
          <input id="f-host" name="hostName" maxLength={120} defaultValue={initial.hostName || ''} />
        </div>
        <div>
          <label htmlFor="f-deadline">RSVP deadline <Opt>(optional)</Opt></label>
          <input id="f-deadline" name="deadline" type="datetime-local" defaultValue={toLocalInput(initial.deadline)} />
        </div>
        <div>
          <label htmlFor="f-cap">Capacity <Opt>(blank = unlimited)</Opt></label>
          <input id="f-cap" name="capacity" type="number" min="1" inputMode="numeric" defaultValue={initial.capacity ?? ''} />
        </div>
        <div>
          <label htmlFor="f-plus">Max plus-ones per guest</label>
          <input id="f-plus" name="maxPlusOnes" type="number" min="0" max="20" inputMode="numeric" defaultValue={initial.maxPlusOnes ?? 2} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="f-desc">Details <Opt>(dress code, program, parking…)</Opt></label>
          <textarea id="f-desc" name="description" maxLength={4000} defaultValue={initial.description || ''} />
        </div>
      </div>
      <div className="mt-[18px] flex flex-wrap items-center gap-2.5">
        <button className="btn btn-primary" type="submit" disabled={busy}>{submitLabel}</button>
      </div>
    </form>
  );
}
