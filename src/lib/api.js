// Backend address. Local development: http://localhost:4000.
// For production, set VITE_API_URL when building (e.g. https://rsvp-api.onrender.com, no trailing slash).
export const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/$/, '');

export const apiUrl = path => API_BASE + path;

export async function api(path, { method = 'GET', body, headers = {} } = {}) {
  let res;
  try {
    res = await fetch(apiUrl(path), {
      method,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Cannot reach the server. Please check your connection and try again.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

// Full links to share (guest page, organizer page)
export const siteUrl = (path, hash = '') => `${window.location.origin}${path}${hash ? `#${hash}` : ''}`;
export const guestPath = id => `/event/${encodeURIComponent(id)}`;
export const managePath = id => `/manage/${encodeURIComponent(id)}`;

export function fmtDate(iso, opts = {}) {
  if (!iso) return '';
  return new Date(iso).toLocaleString(undefined, {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', ...opts,
  });
}

// ISO -> value for <input type="datetime-local"> in the viewer's timezone
export function toLocalInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
// <input type="datetime-local"> value -> ISO (interpreted in the viewer's timezone)
export const fromLocalInput = v => (v ? new Date(v).toISOString() : null);

// Hash params like #key=abc&t=xyz (kept out of server logs)
export const hashParams = hash => new URLSearchParams((hash || '').replace(/^#/, ''));

// Events this browser created (organizer keys) are remembered locally
const STORE = 'rsvp.myEvents';
export function myEvents() {
  try { return JSON.parse(localStorage.getItem(STORE)) || []; } catch { return []; }
}
export function rememberEvent(ev) {
  try {
    const list = myEvents().filter(e => e.id !== ev.id);
    list.unshift(ev);
    localStorage.setItem(STORE, JSON.stringify(list.slice(0, 50)));
  } catch { /* storage unavailable */ }
}
export function forgetEvent(id) {
  try { localStorage.setItem(STORE, JSON.stringify(myEvents().filter(e => e.id !== id))); } catch { /* ignore */ }
}

// A guest's own RSVP on this browser: { id, token }
export function loadMyRsvp(eventId) {
  try { return JSON.parse(localStorage.getItem(`rsvp.mine.${eventId}`)); } catch { return null; }
}
export function saveMyRsvp(eventId, v) {
  try {
    const k = `rsvp.mine.${eventId}`;
    v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k);
  } catch { /* ignore */ }
}
