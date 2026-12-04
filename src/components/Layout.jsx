import { Link, Outlet, useMatch } from 'react-router';

export default function Layout() {
  const onManage = useMatch('/manage/:id');
  return (
    <div className="mx-auto max-w-[880px] px-4 pt-6 pb-16">
      <header className="mb-7 flex items-center justify-between gap-3">
        <Link className="text-lg font-extrabold tracking-tight text-ink no-underline" to="/">
          RSVP<span className="text-accent">.</span>events
        </Link>
        {onManage && <Link className="btn btn-sm" to="/">All my events</Link>}
      </header>
      <Outlet />
    </div>
  );
}
