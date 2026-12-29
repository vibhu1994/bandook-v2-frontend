// =====================================================================
// Talking to the Bandook backend. Every request goes through api().
// =====================================================================

// Empty while developing (the dev server forwards requests, see
// vite.config.js); the backend's full URL in production.
export const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

// The "Connect with Strava" button is a plain link to this backend address.
// The backend sends the browser on to Strava (see backend docs/02-login.md).
export const LOGIN_URL = `${API_BASE}/auth/strava/login`;

const TOKEN_KEY = 'bandook_token';
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = token => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

// An Error that also carries the HTTP status and the backend's error code.
export class ApiError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

// api('/api/settings')                                   -> GET
// api('/api/settings', { method: 'PUT', body: {...} })   -> PUT with JSON
// Returns the parsed JSON, or throws ApiError with the backend's message.
export async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(API_BASE + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    // The server didn't answer at all. On Render's free plan, the first
    // request after a quiet spell can take up to a minute while it wakes up.
    throw new ApiError(0, "Can't reach Bandook right now. If it has been idle, it may take a minute to wake up; try again shortly.");
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Session expired or account gone: forget the token, and tell the app
    // (auth.jsx listens for this event) so it shows the logged-out view.
    if (res.status === 401 && data.code === 'NOT_LOGGED_IN') {
      clearToken();
      window.dispatchEvent(new Event('bandook:logged-out'));
    }
    throw new ApiError(res.status, data.error || `Request failed (${res.status})`, data.code);
  }
  return data;
}

// Download a file (e.g. a pack as CSV) from an endpoint that needs login.
// A plain <a href> can't send our Authorization header, so: fetch the file,
// turn it into a temporary local URL, and click a hidden link to save it.
export async function downloadFile(path, filename) {
  const res = await fetch(API_BASE + path, { headers: { Authorization: `Bearer ${getToken()}` } });
  if (!res.ok) throw new ApiError(res.status, 'Download failed');
  const url = URL.createObjectURL(await res.blob());
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  a.click();
  URL.revokeObjectURL(url);
}
