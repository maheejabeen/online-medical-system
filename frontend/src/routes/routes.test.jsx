import { describe, it, expect, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route } from 'react-router-dom';
import { renderWithProviders, jsonResponse } from '../test/testUtils.jsx';
import { ProtectedRoute, RoleRoute } from './ProtectedRoute.jsx';
import LoginPage from '../pages/auth/LoginPage.jsx';
import { tokenStore } from '../services/apiClient.js';

const user = (role) => ({ id: `u_${role}`, name: `Test ${role}`, email: `${role}@example.com`, role, status: 'active' });

// Mock the backend: /auth/me returns the given role
function mockMe(role) {
  tokenStore.set('test.token', true);
  vi.spyOn(globalThis, 'fetch').mockImplementation((url) => (String(url).endsWith('/auth/me') ? jsonResponse({ data: user(role) }) : jsonResponse({ data: [] })));
}

const guarded = (allow) => (
  <ProtectedRoute><RoleRoute allow={allow}><h1>Secret page</h1></RoleRoute></ProtectedRoute>
);
const extra = (
  <>
    <Route path="/login" element={<h1>Login screen</h1>} />
    <Route path="/unauthorized" element={<h1>Unauthorized screen</h1>} />
  </>
);

describe('Protected and role-protected routes', () => {
  it('sends guests to the login page', async () => {
    renderWithProviders(guarded(['patient']), { route: '/patient/dashboard', path: '/patient/dashboard', extraRoutes: extra });
    expect(await screen.findByText('Login screen')).toBeInTheDocument();
  });

  it('lets the right role in', async () => {
    mockMe('patient');
    renderWithProviders(guarded(['patient']), { route: '/patient/dashboard', path: '/patient/dashboard', extraRoutes: extra });
    expect(await screen.findByText('Secret page')).toBeInTheDocument();
  });

  it('blocks a patient from admin pages', async () => {
    mockMe('patient');
    renderWithProviders(guarded(['admin']), { route: '/admin/dashboard', path: '/admin/dashboard', extraRoutes: extra });
    expect(await screen.findByText('Unauthorized screen')).toBeInTheDocument();
  });

  it('blocks a doctor from patient pages', async () => {
    mockMe('doctor');
    renderWithProviders(guarded(['patient']), { route: '/patient/book', path: '/patient/book', extraRoutes: extra });
    expect(await screen.findByText('Unauthorized screen')).toBeInTheDocument();
  });
});

describe('Login page', () => {
  it('validates fields before calling the API', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch');
    renderWithProviders(<LoginPage />, { route: '/login', path: '/login' });
    await userEvent.clear(screen.getByLabelText(/Email/));
    await userEvent.click(screen.getByRole('button', { name: /^Log in$/ }));
    expect(await screen.findByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows the server error for wrong credentials', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => jsonResponse({ message: 'Incorrect email or password' }, 401));
    renderWithProviders(<LoginPage />, { route: '/login', path: '/login' });
    await userEvent.type(screen.getByLabelText(/Email/), 'patient@example.com');
    await userEvent.type(screen.getByLabelText(/^Password/), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: /^Log in$/ }));
    expect(await screen.findByText('Incorrect email or password')).toBeInTheDocument();
  });

  it('demo login stores the token and goes to the role dashboard', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => jsonResponse({ data: { token: 'tok.en', user: user('doctor') } }));
    renderWithProviders(<LoginPage />, {
      route: '/login', path: '/login', extraRoutes: <Route path="/doctor/dashboard" element={<h1>Doctor home</h1>} />,
    });
    await userEvent.click(screen.getByRole('button', { name: /doctor@example\.com/i }));
    expect(await screen.findByText('Doctor home')).toBeInTheDocument();
    await waitFor(() => expect(localStorage.getItem('oms:token')).toBe('"tok.en"'));
  });
});
