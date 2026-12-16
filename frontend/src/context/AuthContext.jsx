// Authentication state shared through the Context API.
import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import { authService } from '../services/index.js';
import { tokenStore } from '../services/apiClient.js';
import { resetStore } from '../store/actions.js';
import { session } from '../utils/storage.js';

export const AuthContext = createContext(null);

export const ROLE_HOME = {
  patient: '/patient/dashboard',
  doctor: '/doctor/dashboard',
  admin: '/admin/dashboard',
};

export function AuthProvider({ children }) {
  const dispatch = useDispatch();
  const [user, setUser] = useState(null);
  // "checking" while we verify a saved token on first load
  const [status, setStatus] = useState(() => (tokenStore.get() ? 'checking' : 'guest'));

  const clearSession = useCallback(() => {
    tokenStore.clear();
    session.remove('booking-draft');
    setUser(null);
    setStatus('guest');
    dispatch(resetStore());
  }, [dispatch]);

  // On first load: if a token is saved, ask the backend who we are
  useEffect(() => {
    if (!tokenStore.get()) return undefined;
    let cancelled = false;
    authService.me()
      .then((res) => {
        if (!cancelled) {
          setUser(res.data);
          setStatus('authenticated');
        }
      })
      .catch((error) => {
        if (cancelled) return;
        if (error.status === 401 || error.status === 403) clearSession();
        else setStatus('offline'); // backend unreachable — show retry screen
      });
    return () => { cancelled = true; };
  }, [clearSession]);

  // apiClient fires this event when the server says the token expired
  useEffect(() => {
    const handler = () => clearSession();
    window.addEventListener('auth:expired', handler);
    return () => window.removeEventListener('auth:expired', handler);
  }, [clearSession]);

  const login = useCallback(async ({ email, password, remember }) => {
    const res = await authService.login({ email, password });
    tokenStore.set(res.data.token, remember);
    setUser(res.data.user);
    setStatus('authenticated');
    return res.data.user;
  }, []);

  const register = useCallback(async (data) => {
    const res = await authService.register(data);
    tokenStore.set(res.data.token, false);
    setUser(res.data.user);
    setStatus('authenticated');
    return res.data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      /* even if the server call fails, log out locally */
    }
    clearSession();
  }, [clearSession]);

  const updateUser = useCallback((changes) => setUser((prev) => (prev ? { ...prev, ...changes } : prev)), []);

  const retry = useCallback(() => {
    setStatus('checking');
    authService.me()
      .then((res) => { setUser(res.data); setStatus('authenticated'); })
      .catch((error) => (error.status === 401 ? clearSession() : setStatus('offline')));
  }, [clearSession]);

  const value = useMemo(() => ({
    user,
    status,
    isAuthenticated: status === 'authenticated',
    role: user?.role ?? null,
    homePath: user ? ROLE_HOME[user.role] : '/',
    login,
    register,
    logout,
    updateUser,
    retry,
  }), [user, status, login, register, logout, updateUser, retry]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
