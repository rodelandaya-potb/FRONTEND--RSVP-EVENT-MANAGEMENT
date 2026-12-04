import { Link, Outlet, useMatch } from 'react-router';
import AccountMenu from './AccountMenu.jsx';
import Brand from './Brand.jsx';

export default function Layout() {
  const onManage = useMatch('/manage/:id');
  const onHome = useMatch('/');

  // The home page draws its own full-width header
  if (onHome) return <Outlet />;

  return (
    <div className="mx-auto max-w-220 px-4 pt-6 pb-16 sm:px-6">
      <header className="mb-8 flex items-center justify-between gap-3">
        <Link className="text-ink no-underline" to="/"><Brand sub="Events" /></Link>
        <div className="flex items-center gap-3">
          {onManage && <Link className="btn btn-sm" to="/">All my events</Link>}
          <AccountMenu />
        </div>
      </header>
      <Outlet />
    </div>
  );
}
