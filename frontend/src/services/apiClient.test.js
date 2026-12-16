import { describe, it, expect, vi, beforeEach } from 'vitest';
import { request, api, ApiError, tokenStore } from './apiClient.js';
import { jsonResponse } from '../test/testUtils.jsx';

describe('apiClient (Fetch API wrapper)', () => {
  beforeEach(() => { vi.useRealTimers(); });

  it('adds JSON headers and the saved token', async () => {
    tokenStore.set('abc.def', true);
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(() => jsonResponse({ success: true, data: 1 }));
    await api.post('/demo', { a: 1 });
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/demo');
    expect(options.method).toBe('POST');
    expect(options.headers.Authorization).toBe('Bearer abc.def');
    expect(JSON.parse(options.body)).toEqual({ a: 1 });
  });

  it('builds a query string and skips empty values', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(() => jsonResponse({ data: [] }));
    await api.get('/doctors', { search: 'rao', city: '', page: 2 });
    expect(fetchMock.mock.calls[0][0]).toBe('/api/doctors?search=rao&page=2');
  });

  it('throws ApiError with field errors from the backend', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => jsonResponse({ message: 'Please fix the highlighted fields', errors: { email: 'Bad' } }, 400));
    const error = await api.post('/auth/register', {}).catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(400);
    expect(error.errors).toEqual({ email: 'Bad' });
  });

  it('retries a GET once after a network failure', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockImplementationOnce(() => Promise.reject(new TypeError('Failed to fetch')))
      .mockImplementationOnce(() => jsonResponse({ ok: true }));
    const data = await request('/health');
    expect(data).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('reports a friendly message when the server is down', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => Promise.reject(new TypeError('Failed to fetch')));
    const error = await request('/health', { retries: 0 }).catch((e) => e);
    expect(error.isNetworkError).toBe(true);
    expect(error.message).toMatch(/Cannot reach the server/);
  });

  it('fires auth:expired when a logged-in request gets 401', async () => {
    tokenStore.set('expired.token', false);
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => jsonResponse({ message: 'expired' }, 401));
    const listener = vi.fn();
    window.addEventListener('auth:expired', listener);
    await api.get('/auth/me').catch(() => {});
    expect(listener).toHaveBeenCalledOnce();
    window.removeEventListener('auth:expired', listener);
  });
});
