import { Routes, Route, Link } from 'react-router';
import Layout from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import EventPage from './pages/EventPage.jsx';
import ManagePage from './pages/ManagePage.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="event/:id" element={<EventPage />} />
        <Route path="manage/:id" element={<ManagePage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

function NotFound() {
  return (
    <div className="card">
      <h2>Page not found</h2>
      <Link className="btn" to="/">Go to home</Link>
    </div>
  );
}
