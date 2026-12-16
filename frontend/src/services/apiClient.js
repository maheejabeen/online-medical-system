// Central API client built on the Fetch API.
// - Base URL comes from an environment variable (VITE_API_URL)
// - Adds the login token automatically
// - Converts errors into an ApiError class
// - Retries GET requests once when the network fails
import { local, session } from '../utils/storage.js';

export const API_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
const TOKEN_KEY = 'token';

export class ApiError extends Error {
  constructor(message, status = 0, errors = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors; // field errors from backend validation
  }

  get isNetworkError() {
    return this.status === 0;
  }
}

// Token is in localStorage when "remember me" is ticked, otherwise in sessionStorage
export const tokenStore = {
  get: () => local.get(TOKEN_KEY) || session.get(TOKEN_KEY),
  set(token, remember) {
    this.clear();
    (remember ? local : session).set(TOKEN_KEY, token);
  },
  clear() {
    local.remove(TOKEN_KEY);
    session.remove(TOKEN_KEY);
  },
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function buildQuery(params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.append(key, value);
  });
  const text = search.toString();
  return text ? `?${text}` : '';
}

export async function request(path, { method = 'GET', body, params, retries = method === 'GET' ? 1 : 0, signal } = {}) {
  const token = tokenStore.get();
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_URL}${path}${buildQuery(params)}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    if (retries > 0) {
      await wait(600);
      return request(path, { method, body, params, retries: retries - 1, signal });
    }
    throw new ApiError('Cannot reach the server. Please check that the backend is running and try again.', 0);
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    if (response.status === 401 && token) {
      // Session expired: tell the AuthContext to log out
      window.dispatchEvent(new CustomEvent('auth:expired'));
    }
    throw new ApiError(data?.message || `Request failed (${response.status})`, response.status, data?.errors || null);
  }
  return data;
}

// Short helpers
export const api = {
  get: (path, params, options) => request(path, { ...options, params }),
  post: (path, body) => request(path, { method: 'POST', body: body ?? {} }),
  put: (path, body) => request(path, { method: 'PUT', body: body ?? {} }),
  patch: (path, body) => request(path, { method: 'PATCH', body: body ?? {} }),
  delete: (path) => request(path, { method: 'DELETE' }),
};
