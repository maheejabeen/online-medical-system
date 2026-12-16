// Custom hooks. Each hook reuses stateful logic across components.
import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AuthContext } from '../context/AuthContext.jsx';
import { ThemeContext } from '../context/ThemeContext.jsx';
import { ToastContext } from '../context/ToastContext.jsx';
import { local } from '../utils/storage.js';
import { fetchDoctors, fetchSpecialties } from '../features/doctors/doctorsSlice.js';
import { fetchAppointments } from '../features/appointments/appointmentsSlice.js';
import { fetchNotifications } from '../features/notifications/notificationsSlice.js';

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>');
  return ctx;
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
}

// Waits until the user stops typing before updating the value
export function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer); // cleanup on every change
  }, [value, delay]);
  return debounced;
}

// useState that is saved in localStorage
export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => local.get(key, initialValue));
  useEffect(() => {
    local.set(key, value);
  }, [key, value]);
  return [value, setValue];
}

// Sets the browser tab title
export function useDocumentTitle(title) {
  useEffect(() => {
    const previous = document.title;
    document.title = title ? `${title} · Online Medical System` : 'Online Medical System';
    return () => { document.title = previous; };
  }, [title]);
}

// Calls handler when the user clicks outside the element or presses Escape
export function useClickOutside(ref, handler, active = true) {
  useEffect(() => {
    if (!active) return undefined;
    const onPointer = (event) => {
      if (ref.current && !ref.current.contains(event.target)) handler();
    };
    const onKey = (event) => { if (event.key === 'Escape') handler(); };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [ref, handler, active]);
}

// Generic data loader for a service call: { data, loading, error, reload, setData }
export function useFetch(loader, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const res = await loaderRef.current();
      setState({ data: res?.data ?? res, loading: false, error: null, meta: res?.meta });
    } catch (error) {
      setState({ data: null, loading: false, error });
    }
  }, []);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  const setData = useCallback((updater) => setState((s) => ({ ...s, data: typeof updater === 'function' ? updater(s.data) : updater })), []);
  return { ...state, reload: load, setData };
}

// Doctors from Redux (loads once and is cached)
export function useDoctors() {
  const dispatch = useDispatch();
  const { items, status, error, specialties, specialtiesStatus } = useSelector((s) => s.doctors);
  useEffect(() => {
    if (status === 'idle') dispatch(fetchDoctors());
    if (specialtiesStatus === 'idle') dispatch(fetchSpecialties());
  }, [dispatch, status, specialtiesStatus]);
  const reload = useCallback(() => { dispatch(fetchDoctors()); dispatch(fetchSpecialties()); }, [dispatch]);
  return { doctors: items, specialties, loading: status === 'loading' || status === 'idle', error, reload };
}

// Appointments of the logged-in user, from Redux
export function useAppointments({ autoLoad = true } = {}) {
  const dispatch = useDispatch();
  const { items, status, error, saving } = useSelector((s) => s.appointments);
  const reload = useCallback(() => dispatch(fetchAppointments()), [dispatch]);
  useEffect(() => {
    if (autoLoad && status === 'idle') reload();
  }, [autoLoad, status, reload]);
  return { appointments: items, loading: status === 'loading' || (autoLoad && status === 'idle'), error, saving, reload };
}

// Notifications with polling every 60 seconds (cleaned up on unmount)
export function useNotifications({ poll = true } = {}) {
  const dispatch = useDispatch();
  const { items, unread, status } = useSelector((s) => s.notifications);
  useEffect(() => {
    dispatch(fetchNotifications());
    if (!poll) return undefined;
    const timer = setInterval(() => dispatch(fetchNotifications()), 60000);
    return () => clearInterval(timer);
  }, [dispatch, poll]);
  return { notifications: items, unread, loading: status === 'loading' || status === 'idle', reload: () => dispatch(fetchNotifications()) };
}

// Favourite doctors saved per user in localStorage (only doctor ids — no medical data)
export function useFavorites() {
  const { user } = useAuth();
  const [ids, setIds] = useLocalStorage(`favorites:${user?.id ?? 'guest'}`, []);
  const isFavorite = useCallback((id) => ids.includes(id), [ids]);
  const toggleFavorite = useCallback((id) => {
    setIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, [setIds]);
  return { favoriteIds: ids, isFavorite, toggleFavorite };
}
