// Atom: Button. Variants share one consistent style.
import { Link } from 'react-router-dom';

export function Button({
  variant = 'primary', size, block = false, loading = false, icon: Icon, iconRight: IconRight,
  to, href, children, className = '', type = 'button', disabled, ...rest
}) {
  const classes = ['btn', `btn--${variant}`, size && `btn--${size}`, block && 'btn--block', className].filter(Boolean).join(' ');
  const content = (
    <>
      {loading ? <span className="spinner" aria-hidden="true" /> : Icon && <Icon aria-hidden="true" />}
      {children}
      {IconRight && !loading && <IconRight aria-hidden="true" />}
    </>
  );

  if (to) return <Link to={to} className={classes} {...rest}>{content}</Link>;
  if (href) return <a href={href} className={classes} {...rest}>{content}</a>;
  return (
    <button type={type} className={classes} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {content}
    </button>
  );
}

// Icon-only button (always needs an accessible label)
export function IconButton({ icon: Icon, label, variant = 'ghost', size, className = '', ...rest }) {
  return (
    <button type="button" className={`btn btn--${variant} btn--icon ${size ? `btn--${size}` : ''} ${className}`} aria-label={label} title={label} {...rest}>
      <Icon aria-hidden="true" />
    </button>
  );
}
