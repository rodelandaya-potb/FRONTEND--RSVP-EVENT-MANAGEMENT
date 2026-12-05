import { mediaSrc } from '../lib/api.js';
import { useBrand } from '../lib/brand.jsx';
import { RSVP_BUTTON, RSVP_HEADING } from '../lib/labels.js';

const fmtDay = iso => new Date(iso).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
const fmtTime = iso => new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

// Days, hours, minutes until the start (a still picture; the real page counts down live)
function countdown(iso) {
  const s = iso ? Math.max(0, Math.floor((new Date(iso) - Date.now()) / 1000)) : null;
  return [
    [s == null ? '--' : Math.floor(s / 86400), 'Days'],
    [s == null ? '--' : Math.floor(s / 3600) % 24, 'Hours'],
    [s == null ? '--' : Math.floor(s / 60) % 60, 'Minutes'],
  ];
}

// A scaled-down copy of the guest landing page, drawn from what the organizer has typed so far.
// Empty fields show a faded hint of what goes there.
export default function GuestPreview({ ev }) {
  const brand = useBrand();
  const video = mediaSrc(ev.videoUrl);
  const cover = mediaSrc(ev.bannerUrl);
  const hint = v => (v ? '' : 'opacity-45');

  return (
    <div aria-hidden="true" className="theme-guest overflow-hidden rounded-3xl bg-bg text-ink shadow-card ring-1 ring-line">
      {/* Navigation bar */}
      <div className="flex items-center justify-between bg-deep px-4 py-2.5">
        <span className="text-[11px] font-bold text-white">{brand.name}</span>
        <span className="rounded-full bg-sun px-2.5 py-0.5 text-[10px] font-bold text-cta-ink">RSVP</span>
      </div>

      {/* Hero */}
      <div className="relative overflow-hidden bg-deep px-4 pt-5 pb-9 text-white">
        {video ? (
          <>
            <video src={video} poster={cover || undefined} autoPlay muted loop playsInline className="absolute inset-0 size-full object-cover" />
            <div className="absolute inset-0 bg-linear-to-r from-deep via-deep/80 to-deep/30" />
          </>
        ) : (
          <span className="absolute -top-20 -right-16 size-56 rounded-full bg-lagoon/70 blur-3xl" />
        )}
        <div className={`relative grid items-center gap-3 ${cover ? 'grid-cols-[1fr_7.5rem]' : ''}`}>
          <div className="min-w-0">
            <p className="m-0 text-xs text-white/85">Dear guest,</p>
            <p className="mt-0.5 mb-2 text-[10px] leading-snug text-white/70">
              {ev.hostName ? `${ev.hostName} requests the pleasure of your company at` : 'You are cordially invited to'}
            </p>
            <p className={`m-0 text-2xl leading-[1.05] font-display font-bold tracking-tight wrap-break-word ${hint(ev.title)}`}>
              {ev.title || 'Your event name'}
            </p>
            <p className={`mt-2 mb-0 text-xs font-semibold text-sun ${hint(ev.startsAt)}`}>
              {ev.startsAt ? fmtDay(ev.startsAt) : 'Event date'}
            </p>
            <span className="mt-3 inline-block rounded-full bg-sun px-3 py-1.5 text-[10px] font-bold text-cta-ink">Respond to invitation</span>
          </div>
          {cover && <img src={cover} alt="" className="aspect-4/3 w-full rounded-xl object-cover ring-1 ring-white/10" />}
        </div>
        <div className="relative mt-4 flex gap-1.5">
          {countdown(ev.startsAt).map(([n, label]) => (
            <span key={label} className="w-12 rounded-lg bg-white/8 py-1.5 text-center ring-1 ring-white/10">
              <b className="block text-base leading-none tabular-nums">{typeof n === 'number' ? String(n).padStart(2, '0') : n}</b>
              <span className="text-[9px] text-white/65">{label}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Details strip */}
      <div className="relative mx-3 -mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-line shadow-card">
        {[
          ['Date', ev.startsAt && new Date(ev.startsAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })],
          ['Time', ev.startsAt && fmtTime(ev.startsAt) + (ev.endsAt ? ` – ${fmtTime(ev.endsAt)}` : '')],
          ['Venue', ev.location],
          ['Dress code', ev.dressCode],
        ].map(([label, value]) => (
          <div key={label} className="min-w-0 bg-surface px-3 py-2">
            <p className="m-0 text-[9px] text-muted">{label}</p>
            <p className={`m-0 truncate text-[11px] font-semibold ${hint(value)}`}>{value || '—'}</p>
          </div>
        ))}
      </div>

      {/* What follows on the page */}
      <div className="flex flex-wrap gap-1.5 px-4 pt-4">
        {[
          ['Video', ev.introVideoUrl],
          ['Program', ev.program?.length],
          ['Dress code', ev.dressCodeWomen?.length || ev.dressCodeMen?.length || ev.dressCodeImages?.length],
          ['Venue map', ev.location || ev.mapUrl],
          ['Questions', ev.faq?.length],
        ].map(([label, on]) => (
          <span key={label} className={`rounded-full border border-line px-2 py-0.5 text-[10px] font-semibold ${on ? 'text-accent' : 'text-muted opacity-60'}`}>
            {label}
          </span>
        ))}
      </div>

      {/* RSVP section */}
      <div className="mt-4 bg-deep px-4 py-4">
        <p className="m-0 text-sm font-display font-bold text-white">Kindly respond</p>
        <div className="mt-2.5 rounded-xl bg-surface p-3">
          <p className="m-0 text-[11px] font-bold text-deep">{ev.rsvpHeading?.trim() || RSVP_HEADING}</p>
          <div className="mt-2 grid gap-1.5">
            <span className="rounded-md border border-line px-2 py-1 text-[10px] text-muted">Full name</span>
            <span className="rounded-md border border-line px-2 py-1 text-[10px] text-muted">Email address</span>
            <span className="rounded-md border border-line px-2 py-1 text-[10px] text-muted">Mobile number</span>
          </div>
          <span className="mt-2.5 inline-block rounded-full bg-sun px-3 py-1 text-[10px] font-bold text-cta-ink">{ev.rsvpButton?.trim() || RSVP_BUTTON}</span>
        </div>
      </div>
    </div>
  );
}
