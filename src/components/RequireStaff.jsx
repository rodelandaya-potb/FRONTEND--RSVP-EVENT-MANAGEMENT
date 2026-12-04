import { useAuth } from '../lib/auth.jsx';
import LoginPage from '../pages/LoginPage.jsx';

// Organizer pages render only for a signed-in staff member; everyone else sees the sign-in page
// at the same address, so an organizer link opens its event right after signing in.
export default function RequireStaff({ children }) {
  const { status, user } = useAuth();
  if (status === 'loading') return <p className="p-8 text-center text-muted">Loading…</p>;
  if (!user) return <LoginPage />;
  return children;
}
