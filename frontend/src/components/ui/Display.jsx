// Display atoms: Card, Badge, StatusBadge, Tag, Avatar, RatingStars, Tooltip
import { useState } from 'react';
import { Star, Clock, CheckCircle2, CalendarCheck, XCircle, Ban } from 'lucide-react';
import { STATUS_META } from '../../utils/appointments.js';
import { initials } from '../../utils/format.js';

export function Card({ title, icon: Icon, actions, children, className = '', as: Tag = 'section', ...rest }) {
  return (
    <Tag className={`card ${className}`} {...rest}>
      {(title || actions) && (
        <header className="card__header">
          {title && <h2 className="card__title">{Icon && <Icon aria-hidden="true" />}{title}</h2>}
          {actions && <div className="row">{actions}</div>}
        </header>
      )}
      {children}
    </Tag>
  );
}

export const Badge = ({ tone = 'default', icon: Icon, children, className = '' }) => (
  <span className={`badge ${tone !== 'default' ? `badge--${tone}` : ''} ${className}`}>
    {Icon && <Icon aria-hidden="true" />}{children}
  </span>
);

const STATUS_ICONS = { pending: Clock, confirmed: CalendarCheck, completed: CheckCircle2, cancelled: Ban, rejected: XCircle };

// Status always shows icon + text (never color alone)
export function StatusBadge({ status }) {
  const meta = STATUS_META[status] || { label: status, tone: 'neutral' };
  return <Badge tone={meta.tone} icon={STATUS_ICONS[status]}>{meta.label}</Badge>;
}

const GENERIC_TONES = {
  active: 'success', approved: 'success', resolved: 'success', published: 'success', visible: 'success',
  pending: 'warning', open: 'warning', 'in-progress': 'info', draft: 'neutral',
  inactive: 'neutral', rejected: 'danger', closed: 'neutral', hidden: 'neutral',
  high: 'danger', medium: 'warning', low: 'neutral',
};
export const ToneBadge = ({ value }) => <Badge tone={GENERIC_TONES[value] || 'default'}>{String(value).replace('-', ' ')}</Badge>;

export const Tag = ({ children }) => <span className="tag">{children}</span>;

// Avatar with image + initials fallback when the image is missing or broken
export function Avatar({ name = '', src, size = 40, rounded = false }) {
  const [broken, setBroken] = useState(false);
  const hue = [...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % 4;
  const tints = ['#E6D5C1', '#EBD9C4', '#E3D3C3', '#E9DCCB'];
  return (
    <span className={`avatar ${rounded ? 'avatar--rounded' : ''}`} style={{ width: size, height: size, fontSize: size * 0.36, background: tints[hue] }} aria-hidden={!src || broken ? undefined : 'true'}>
      {src && !broken
        ? <img src={src} alt={name} loading="lazy" onError={() => setBroken(true)} />
        : <span aria-label={name} role="img">{initials(name)}</span>}
    </span>
  );
}

export function RatingStars({ value = 0, count, size = 16, showValue = true }) {
  const rounded = Math.round(value);
  return (
    <span className="stars" aria-label={`Rated ${value} out of 5${count !== undefined ? `, ${count} reviews` : ''}`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} width={size} height={size} className={n <= rounded ? '' : 'star--empty'} fill={n <= rounded ? 'currentColor' : 'none'} aria-hidden="true" />
      ))}
      {showValue && <span className="text-sm fw-600" style={{ color: 'var(--color-text-heading)', marginLeft: 6 }}>{value ? value.toFixed(1) : 'New'}</span>}
      {count !== undefined && <span className="text-xs text-muted" style={{ marginLeft: 4 }}>({count})</span>}
    </span>
  );
}

// Interactive star input (radio-group pattern, keyboard accessible)
export function RatingInput({ value, onChange, error, label = 'Your rating' }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <div className="field">
      <span className="field__label" id="rating-label">{label}<span className="req" aria-hidden="true">*</span></span>
      <div className="stars stars--input" role="radiogroup" aria-labelledby="rating-label" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? 's' : ''}`}
            onMouseEnter={() => setHover(n)} onClick={() => onChange(n)}>
            <Star className={n <= shown ? '' : 'star--empty'} fill={n <= shown ? 'currentColor' : 'none'} aria-hidden="true" />
          </button>
        ))}
      </div>
      {error && <p className="field__error" role="alert">{error}</p>}
    </div>
  );
}

export const Tooltip = ({ text, children }) => (
  <span className="tooltip">
    {children}
    <span className="tooltip__text" role="tooltip">{text}</span>
  </span>
);
