export const backend = (import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000').replace(/\/+$/, '');

export async function api(user, path, body) {
  const headers = { Authorization: 'Bearer ' + await user.getIdToken() };
  const options = { headers, signal: globalThis.AbortSignal?.timeout?.(90000) };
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
