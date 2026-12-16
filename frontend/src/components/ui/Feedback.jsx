// Loading, empty, error and alert states.
import { AlertTriangle, CheckCircle2, Info, Inbox, RefreshCw, CircleAlert, FlaskConical } from 'lucide-react';
import { Button } from './Button.jsx';

export const Spinner = ({ label = 'Loading' }) => <span className="spinner" role="status" aria-label={label} />;

export function PageLoader({ label = 'Loading…' }) {
  return (
    <div className="page-loader" role="status" aria-live="polite">
      <span className="spinner spinner--lg" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function Skeleton({ width = '100%', height = 14, radius, style, className = '' }) {
  return <span className={`skeleton ${className}`} aria-hidden="true" style={{ display: 'block', width, height, borderRadius: radius, ...style }} />;
}

// A grid of card-shaped skeletons
export function SkeletonCards({ count = 6, height = 220, className = 'grid grid-auto' }) {
  return (
    <div className={className} role="status" aria-label="Loading content">
      {Array.from({ length: count }, (_, i) => (
        <div className="card" key={i}>
          <div className="row mb-4"><Skeleton width={56} height={56} radius="50%" /><div className="flex-1 stack-sm"><Skeleton width="70%" /><Skeleton width="45%" /></div></div>
          <Skeleton height={height - 120} />
        </div>
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 5 }) {
  return (
    <div className="card" role="status" aria-label="Loading table">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="row" style={{ padding: '12px 0' }}>
          <Skeleton width={36} height={36} radius="50%" />
          <Skeleton width="30%" /><Skeleton width="20%" /><Skeleton width="15%" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title = 'Nothing here yet', message, action }) {
  return (
    <div className="state">
      <div className="state__icon"><Icon aria-hidden="true" /></div>
      <h3>{title}</h3>
      {message && <p>{message}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong', message = 'We could not load this information.', onRetry }) {
  return (
    <div className="state state--error" role="alert">
      <div className="state__icon"><CircleAlert aria-hidden="true" /></div>
      <h3>{title}</h3>
      <p>{message}</p>
      {onRetry && <Button variant="secondary" icon={RefreshCw} onClick={onRetry}>Try again</Button>}
    </div>
  );
}

const ALERT_ICONS = { info: Info, success: CheckCircle2, warning: AlertTriangle, danger: CircleAlert, demo: FlaskConical };

export function Alert({ type = 'info', title, children, className = '' }) {
  const Icon = ALERT_ICONS[type];
  return (
    <div className={`alert alert--${type} ${className}`} role={type === 'danger' ? 'alert' : 'note'}>
      <Icon aria-hidden="true" />
      <div>
        {title && <p className="alert__title">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
}

// Used on every page that shows health information
export function DemoNotice({ children }) {
  return (
    <Alert type="demo" title="Demonstration data">
      {children || 'All people and medical information here are fictional. This academic project does not give medical advice.'}
    </Alert>
  );
}

export function ProgressBar({ value, max = 100, label }) {
  const percent = Math.round((Math.min(value, max) / max) * 100) || 0;
  return (
    <div className="progress" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className="progress__bar" style={{ width: `${percent}%` }} />
    </div>
  );
}
