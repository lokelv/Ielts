// Fetch wrapper: JSON, CSRF header, friendly errors.
export class ApiError extends Error { constructor(msg, status) { super(msg); this.status = status; } }

export async function api(path, { method = 'GET', body, raw = false, signal } = {}) {
  let res;
  try {
    // In the browser-only build, requests are answered by the in-page API (web/local-server.js).
    res = await (window.__localFetch || fetch)(`api${path}`, {
      method, signal, credentials: 'same-origin',
      headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), 'X-Requested-With': 'ielts-coach' },
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new ApiError('Cannot reach the app server. Is it still running on your computer?', 0);
  }
  if (raw) { if (!res.ok) { let m = 'Request failed'; try { m = (await res.json()).error || m; } catch { } throw new ApiError(m, res.status); } return res; }
  let data = null;
  try { data = await res.json(); } catch { }
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('/auth/')) { window.dispatchEvent(new CustomEvent('auth-expired')); }
    throw new ApiError(data?.error || `Request failed (${res.status})`, res.status);
  }
  return data;
}
export const get = (p) => api(p);
export const post = (p, body = {}) => api(p, { method: 'POST', body });
export const put = (p, body = {}) => api(p, { method: 'PUT', body });
export const patch = (p, body = {}) => api(p, { method: 'PATCH', body });
export const del = (p, body = {}) => api(p, { method: 'DELETE', body });
