import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import AccountMenu from '../components/AccountMenu.jsx';
import Brand from '../components/Brand.jsx';
import EventForm from '../components/EventForm.jsx';
import GuestPreview from '../components/GuestPreview.jsx';
import { useTitle } from '../components/ui.jsx';
import { api, managePath } from '../lib/api.js';
import { useBrandChoice } from '../lib/brand.jsx';
import { BRANDS, DEFAULT_BRAND } from '../lib/brands.js';

const STEPS = [
  { title: 'Create your event', text: 'Enter the schedule, venue, cover, and guest limits.' },
  { title: 'Send the invitation link', text: 'Share one link by email, Messenger, or SMS.' },
  { title: 'Track responses', text: 'See who is attending, check guests in at the door, and export the list.' },
];

const enter = n => ({ animationDelay: `${100 + n * 110}ms` });
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function Home() {
  const [brand, chooseBrand] = useBrandChoice();
  useTitle(`Event RSVP | ${brand.name}`);
  const navigate = useNavigate();
  // Every event of the Group, shared by all staff. Only the chosen brand's events are listed;
  // events saved before brands existed belong to the default brand.
  const [allEvents, setAllEvents] = useState([]);
  useEffect(() => {
    let cancelled = false;
    api('/api/events').then(list => { if (!cancelled) setAllEvents(upcomingFirst(list)); }).catch(() => {});
    return () => { cancelled = true; };
  }, []);
  const mine = allEvents.filter(e => (e.brandId || DEFAULT_BRAND.id) === brand.id);
  const [draft, setDraft] = useState({});

  async function create(data) {
    const { id, adminKey } = await api('/api/events', { method: 'POST', body: data });
    navigate(`${managePath(id)}#key=${encodeURIComponent(adminKey)}&new=1`);
  }

  return (
    <div className="min-h-screen">
      <header className="relative overflow-hidden bg-deep bg-linear-to-br from-deep via-deep to-lagoon/60 text-white">
        <HeroArt />

        <nav aria-label="Main" className="relative mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
          {/* Below large screens the brand picker already shows the company name, so only the logo shows here */}
          <Brand size="size-14 sm:size-20" light sub="Events" textClass="hidden lg:block" />
          <div className="flex min-w-0 items-center gap-3 sm:gap-5">
            <BrandPicker brand={brand} onChange={chooseBrand} />
            {mine.length > 0 && <a href="#mine" className="hidden text-sm font-medium whitespace-nowrap text-white/80 no-underline hover:text-white md:inline">Events</a>}
            {/* Phones use the large button in the hero instead */}
            <a href="#create" className="hidden flex-none rounded-full bg-sun px-4 py-2 text-sm font-bold whitespace-nowrap text-cta-ink no-underline transition hover:-translate-y-0.5 hover:brightness-105 sm:inline-block">
              Create an event
            </a>
            <AccountMenu light />
          </div>
        </nav>

        <div className="relative mx-auto max-w-6xl px-5 pt-10 pb-44 sm:px-8 md:pt-16 md:pb-52">
          <div className="max-w-2xl">
            <h1 className="animate-rise m-0 text-[clamp(2.4rem,6vw,4.25rem)] leading-[1.05] font-bold tracking-tight text-balance text-white" style={enter(0)}>
              Event invitations and RSVPs, managed in one place
            </h1>
            <p className="animate-rise mt-5 mb-0 max-w-xl text-lg text-white/75" style={enter(1)}>
              Create your event, send one invitation link, and see each guest's response as it arrives.
              Guests respond from the link without an account.
            </p>
            <div className="animate-rise mt-8 flex flex-wrap items-center gap-x-6 gap-y-3" style={enter(2)}>
              <a href="#create" className="rounded-full bg-sun px-7 py-3.5 font-bold text-cta-ink no-underline shadow-lg shadow-black/20 transition hover:-translate-y-0.5 hover:brightness-105">
                Create an event
              </a>
              <a href="#how" className="font-semibold text-white/85 no-underline hover:text-white">How it works</a>
            </div>
          </div>

          <ol id="how" aria-label="How it works" className="relative mt-14 grid list-none gap-3 p-0 sm:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="animate-rise rounded-2xl bg-white/8 p-5 ring-1 ring-white/10 backdrop-blur-sm" style={enter(3 + i)}>
                <span className="grid size-8 place-items-center rounded-full bg-sun text-sm font-display font-bold text-cta-ink">{i + 1}</span>
                <strong className="mt-3 block text-white">{s.title}</strong>
                <span className="mt-1 block text-sm text-white/70">{s.text}</span>
              </li>
            ))}
          </ol>
        </div>
      </header>

      <main className="relative mx-auto -mt-16 flex max-w-6xl flex-col gap-12 px-5 pb-20 sm:px-8">
        {mine.length > 0 && <MyEvents events={mine} />}

        <div id="create" className="grid scroll-mt-6 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
          <section className="card" aria-labelledby="create-title">
            <h2 id="create-title" className="mb-1 text-2xl font-display font-bold">Create an event</h2>
            <p className="mt-0 mb-6 text-muted">Fields marked optional can be completed later from your organizer page.</p>
            <EventForm
              submitLabel="Create event"
              onSubmit={create}
              onValuesChange={setDraft}
              brandId={brand.id}
              onBrandChange={chooseBrand}
              footnote="You will receive the invitation link on the next page."
            />
          </section>

          <aside className="flex flex-col gap-3 lg:sticky lg:top-6" aria-label="Invitation preview">
            <p className="m-0 text-sm font-semibold text-muted">Preview of the invitation page your guests will open</p>
            <GuestPreview ev={draft} />
          </aside>
        </div>
      </main>

      <footer className="border-t border-line px-5 py-8 sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <Brand sub="Events" />
          <p className="m-0 text-sm text-muted">Invitations and RSVPs for {brand.name} events.</p>
        </div>
      </footer>
    </div>
  );
}

// Switches the whole interface to another company brand of the Group
function BrandPicker({ brand, onChange }) {
  if (BRANDS.length < 2) return null;
  return (
    <label className="m-0 flex min-w-0 items-center gap-2 text-sm font-medium text-white/80">
      <span className="sr-only lg:not-sr-only">Brand</span>
      <select
        value={brand.id}
        onChange={e => onChange(e.target.value)}
        className="w-auto max-w-full min-w-0 truncate sm:max-w-60 rounded-full border-white/25 bg-white/10 py-1.5 pr-8 pl-3 text-sm font-semibold text-white [&>option]:text-ink"
      >
        {BRANDS.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
      </select>
    </label>
  );
}

// Sun, flight path and waves in the active brand's colors.
function HeroArt() {
  const [motion] = useState(() => !reducedMotion());
  const flight = 'M-80 470 C 300 240, 700 620, 1100 300 S 1460 120, 1560 160';
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <span className="absolute -top-40 -left-32 size-128 animate-drift rounded-full bg-lagoon/60 blur-3xl" />
      <svg viewBox="0 0 1440 720" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full opacity-35 md:opacity-100">
        <defs>
          <radialGradient id="home-sun" cx="40%" cy="38%" r="65%">
            <stop offset="0" style={{ stopColor: 'var(--brand-lemon)' }} />
            <stop offset="1" style={{ stopColor: 'var(--brand-tangerine)' }} />
          </radialGradient>
          <radialGradient id="home-glow">
            <stop offset="0" stopOpacity=".4" style={{ stopColor: 'var(--brand-sun)' }} />
            <stop offset="1" stopOpacity="0" style={{ stopColor: 'var(--brand-sun)' }} />
          </radialGradient>
        </defs>
        <circle cx="1150" cy="330" r="330" fill="url(#home-glow)" />
        <circle cx="1150" cy="330" r="190" fill="url(#home-sun)" />
        <path id="home-flight" d={flight} fill="none" stroke="rgba(255,255,255,.5)" strokeWidth="3" strokeDasharray="2 14" strokeLinecap="round" />
        <g transform={motion ? undefined : 'translate(1100 300) rotate(-35)'}>
          <path fill="#fff" d="M-30 0 L20 -4 L35 0 L20 4 Z M-5 -3 L-20 -30 L-10 -30 L12 -3 Z M-5 3 L-20 30 L-10 30 L12 3 Z M-27 -2 L-36 -14 L-31 -14 L-20 -2 Z M-27 2 L-36 14 L-31 14 L-20 2 Z" />
          {motion && <animateMotion dur="16s" repeatCount="indefinite" rotate="auto"><mpath href="#home-flight" /></animateMotion>}
        </g>
        <path className="fill-lagoon" fillOpacity=".55" d="M0 560 C 240 520, 480 600, 720 570 S 1200 520, 1440 560 L1440 720 L0 720 Z" />
        <path className="fill-sky" fillOpacity=".45" d="M0 610 C 300 570, 560 650, 860 615 S 1260 580, 1440 610 L1440 720 L0 720 Z" />
        <path style={{ fill: 'var(--bg)' }} d="M0 660 C 260 630, 600 700, 900 668 S 1280 640, 1440 662 L1440 720 L0 720 Z" />
      </svg>
    </div>
  );
}

// Upcoming events first (soonest on top), then past events (most recent on top)
function upcomingFirst(list) {
  const t = Date.now();
  const at = e => new Date(e.startsAt).getTime();
  const next = list.filter(e => at(e) >= t).sort((a, b) => at(a) - at(b));
  const past = list.filter(e => at(e) < t).sort((a, b) => at(b) - at(a));
  return [...next, ...past];
}

function MyEvents({ events }) {
  const now = Date.now();
  return (
    <section id="mine" aria-labelledby="mine-title" className="scroll-mt-6">
      <h2 id="mine-title" className="mb-4 text-xl font-display font-bold">Events</h2>
      <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
        {events.map(e => {
          const d = e.startsAt ? new Date(e.startsAt) : null;
          const days = d ? Math.ceil((d - now) / 86400000) : null;
          const when = days == null ? '' : days > 1 ? `In ${days} days` : days === 1 ? 'Tomorrow' : days === 0 ? 'Today' : 'Past event';
          return (
            <li key={e.id}>
              <Link
                to={`${managePath(e.id)}#key=${encodeURIComponent(e.adminKey)}`}
                className="group flex h-full items-center gap-4 rounded-2xl border border-line bg-surface p-3 pr-4 text-ink no-underline shadow-card transition hover:-translate-y-0.5 hover:border-lagoon/40"
              >
                <span className="flex w-16 flex-none flex-col items-center rounded-xl bg-deep py-2 text-white">
                  <span className="text-xs text-white/70">{d ? d.toLocaleDateString(undefined, { month: 'short' }) : '—'}</span>
                  <b className="text-2xl leading-none font-display font-bold text-sun tabular-nums">{d ? d.getDate() : '–'}</b>
                </span>
                <span className="min-w-0 flex-1">
                  <strong className="block truncate">{e.title}</strong>
                  <span className={`text-sm ${days != null && days < 0 ? 'text-muted' : 'font-semibold text-accent'}`}>{when}</span>
                </span>
                <span aria-hidden="true" className="text-muted transition group-hover:translate-x-0.5 group-hover:text-accent">
                  <svg viewBox="0 0 24 24" className="size-5 fill-none stroke-current stroke-2"><path d="m9 6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
