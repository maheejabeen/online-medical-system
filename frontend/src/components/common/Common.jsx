// Shared small components: Logo, SearchInput, ThemeToggle, SpecialtyIcon, ScrollToTop
import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Search, X, Moon, Sun, Stethoscope, HeartPulse, Sparkles, Baby, Bone, Brain, Flower2, Ear, Eye, HeartHandshake, Smile, Cross,
} from 'lucide-react';
import { useTheme } from '../../hooks/index.js';

export function Logo({ to = '/', compact = false }) {
  return (
    <Link to={to} className="logo" aria-label="Online Medical System home">
      <span className="logo__mark"><Cross aria-hidden="true" /></span>
      {!compact && (
        <span>
          Online Medical
          <small>System · Demo</small>
        </span>
      )}
    </Link>
  );
}

export function SearchInput({ value, onChange, placeholder = 'Search…', label = 'Search', className = '', ...rest }) {
  return (
    <div className={`input-group ${value ? 'input-group--action' : ''} ${className}`} role="search">
      <Search className="input-group__icon" aria-hidden="true" />
      <input
        type="search"
        className="input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
        {...rest}
      />
      {value && (
        <button type="button" className="btn btn--ghost btn--icon btn--sm input-group__action" onClick={() => onChange('')} aria-label="Clear search">
          <X aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  return (
    <button type="button" className="btn btn--ghost btn--icon" onClick={toggleTheme} aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'} title="Toggle theme">
      {isDark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
    </button>
  );
}

// Map icon names stored in the backend to Lucide components (Map object)
const SPECIALTY_ICONS = new Map(Object.entries({
  Stethoscope, HeartPulse, Sparkles, Baby, Bone, Brain, Flower2, Ear, Eye, HeartHandshake, Smile,
}));
export const SPECIALTY_ICON_NAMES = [...SPECIALTY_ICONS.keys()];

export function SpecialtyIcon({ name, ...props }) {
  const Icon = SPECIALTY_ICONS.get(name) || Stethoscope;
  return <Icon aria-hidden="true" {...props} />;
}

// Scroll to top when the route changes
export function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}
