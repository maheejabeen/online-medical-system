// Theme + global preferences (Context API), saved in localStorage.
import { createContext, useEffect, useMemo, useState, useCallback } from 'react';
import { local } from '../utils/storage.js';

export const ThemeContext = createContext(null);

const DEFAULT_PREFS = {
  theme: 'system', // light | dark | system
  fontScale: 1, // 0.9 | 1 | 1.1
  language: 'en', // demonstration only
  compactTables: false,
  notifyEmail: true,
  notifySms: false,
  notifyReminders: true,
  showOnlineStatus: true,
  shareDataForResearch: false,
};

function systemPrefersDark() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;
}

export function ThemeProvider({ children }) {
  const [prefs, setPrefs] = useState(() => ({ ...DEFAULT_PREFS, ...local.get('preferences', {}) }));
  const [systemDark, setSystemDark] = useState(systemPrefersDark);

  // Listen for OS theme changes (subscription with cleanup)
  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!media) return undefined;
    const onChange = (e) => setSystemDark(e.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  const resolvedTheme = prefs.theme === 'system' ? (systemDark ? 'dark' : 'light') : prefs.theme;

  // Apply to <html> and persist
  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme;
    document.documentElement.style.setProperty('--font-scale', String(prefs.fontScale));
    document.documentElement.lang = prefs.language;
    local.set('preferences', prefs);
  }, [prefs, resolvedTheme]);

  const updatePreferences = useCallback((changes) => setPrefs((prev) => ({ ...prev, ...changes })), []);
  const toggleTheme = useCallback(() => setPrefs((prev) => ({ ...prev, theme: resolvedTheme === 'dark' ? 'light' : 'dark' })), [resolvedTheme]);
  const resetPreferences = useCallback(() => setPrefs(DEFAULT_PREFS), []);

  const value = useMemo(
    () => ({ preferences: prefs, theme: resolvedTheme, toggleTheme, updatePreferences, resetPreferences }),
    [prefs, resolvedTheme, toggleTheme, updatePreferences, resetPreferences],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
