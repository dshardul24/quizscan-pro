const endpoint = new URL(import.meta.env.VITE_BACKEND_URL || (import.meta.env.DEV ? 'http://localhost:5000' : location.origin));
const local = ['localhost', '127.0.0.1'].includes(location.hostname) && ['localhost', '127.0.0.1'].includes(endpoint.hostname);
export const backend = endpoint.protocol === 'https:' || (local && endpoint.protocol === 'http:')
  ? endpoint.origin : null;

export async function api(user, path, body) {
  if (!backend) throw new Error('A secure API connection is required.');
  const headers = { Authorization: 'Bearer ' + await user.getIdToken() };
  const options = { headers, redirect: 'error', cache: 'no-store', credentials: 'omit', signal: globalThis.AbortSignal?.timeout?.(90000) };
  if (body !== undefined) {
    options.method = 'POST';
    if (body instanceof FormData) options.body = body;
    else {
      headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(body);
    }
  }
  const response = await fetch(backend + '/api/' + path, options);
  const data = await response.json().catch(() => { throw new Error('Unexpected response. Check your backend URL.'); });
  if (!response.ok) throw Object.assign(new Error(data.error || 'Request failed.'), { status: response.status });
  return data;
}
