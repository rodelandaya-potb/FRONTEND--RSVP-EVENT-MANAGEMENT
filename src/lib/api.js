// Backend address. Local development: http://localhost:4000.
// For production, set VITE_API_URL when building (e.g. https://rsvp-api.onrender.com, no trailing slash).
export const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/$/, '');

export const apiUrl = path => API_BASE + path;

// Staff sign-in token from Supabase (kept current by AuthProvider in auth.jsx). Guests never have one.
let token = '';
export const getToken = () => token;
export const setToken = t => { token = t || ''; };
const authHeader = () => (getToken() ? { Authorization: `Bearer ${getToken()}` } : {});
// The server rejected the sign-in: AuthProvider signs out and the sign-in page shows.
function signedOut() {
  if (!getToken()) return;
  setToken('');
  window.dispatchEvent(new Event('rsvp:signed-out'));
}

export async function api(path, { method = 'GET', body, headers = {} } = {}) {
  let res;
  try {
    res = await fetch(apiUrl(path), {
      method,
      headers: { ...authHeader(), ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Cannot reach the server. Please check your connection and try again.');
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) signedOut();
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

// Downloads a file that needs the staff sign-in (for example the guest list CSV).
export async function downloadFile(path, filename, headers = {}) {
  const res = await fetch(apiUrl(path), { headers: { ...authHeader(), ...headers } });
  if (res.status === 401) signedOut();
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `Download failed (${res.status})`);
  }
  const href = URL.createObjectURL(await res.blob());
  const a = Object.assign(document.createElement('a'), { href, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

// Pictures and videos uploaded to the backend are stored as "/uploads/…"; outside links stay as they are.
export const mediaSrc = u => (u && u.startsWith('/uploads/') ? API_BASE + u : u || '');

export const UPLOAD_LIMITS = { image: 8, video: 60 }; // MB, same as the backend

// Uploads one file and reports progress (0–1). Resolves to the stored path, e.g. "/uploads/abc.jpg".
export function uploadFile(file, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', apiUrl('/api/uploads'));
    xhr.setRequestHeader('Content-Type', file.type);
    if (getToken()) xhr.setRequestHeader('Authorization', `Bearer ${getToken()}`);
    xhr.upload.onprogress = e => e.lengthComputable && onProgress?.(e.loaded / e.total);
    xhr.onload = () => {
      let data = {};
      try { data = JSON.parse(xhr.responseText); } catch { /* not JSON */ }
      if (xhr.status === 401) signedOut();
      if (xhr.status >= 200 && xhr.status < 300) resolve(data.url);
      else reject(new Error(data.error || `Upload failed (${xhr.status})`));
    };
    xhr.onerror = () => reject(new Error('The upload did not finish. Please check your connection and try again.'));
    xhr.send(file);
  });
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
