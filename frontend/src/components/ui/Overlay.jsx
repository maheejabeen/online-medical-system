// Modal, ConfirmDialog and DropdownMenu.
import { useEffect, useRef, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { X, AlertTriangle, Trash2 } from 'lucide-react';
import { Button, IconButton } from './Button.jsx';
import { useClickOutside } from '../../hooks/index.js';

export function Modal({ open, onClose, title, children, footer, size, labelledBy = 'modal-title' }) {
  const dialogRef = useRef(null);
  // keep the latest onClose in a ref so the effect below runs only when "open" changes
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);

  useEffect(() => {
    if (!open) return undefined;
    const previouslyFocused = document.activeElement;
    document.body.style.overflow = 'hidden'; // stop page scrolling behind modal
    // focus the first focusable element
    const focusable = dialogRef.current?.querySelector('input, select, textarea, button:not([aria-label="Close dialog"])');
    (focusable || dialogRef.current)?.focus();

    const onKey = (event) => {
      if (event.key === 'Escape') onCloseRef.current();
      // simple focus trap
      if (event.key === 'Tab' && dialogRef.current) {
        const items = dialogRef.current.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      previouslyFocused?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  return createPortal(
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={dialogRef} className={`modal ${size ? `modal--${size}` : ''}`} role="dialog" aria-modal="true" aria-labelledby={labelledBy} tabIndex={-1}>
        <div className="modal__header">
          <h2 id={labelledBy}>{title}</h2>
          <IconButton icon={X} label="Close dialog" size="sm" onClick={onClose} />
        </div>
        <div className="modal__body">{children}</div>
        {footer && <div className="modal__footer">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

// Confirmation dialog used before destructive actions
export function ConfirmDialog({
  open, onClose, onConfirm, title = 'Are you sure?', message, confirmLabel = 'Confirm', tone = 'danger', loading = false, children,
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      labelledBy="confirm-title"
      footer={(
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>Go back</Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} onClick={onConfirm} loading={loading} icon={tone === 'danger' ? Trash2 : undefined}>{confirmLabel}</Button>
        </>
      )}
    >
      <div className={`confirm-icon ${tone === 'warning' ? 'confirm-icon--warning' : ''}`}><AlertTriangle aria-hidden="true" /></div>
      {message && <p>{message}</p>}
      {children}
    </Modal>
  );
}

// Dropdown menu: trigger(open, toggle) renders the button; children render items
export function DropdownMenu({ trigger, children, align = 'right', menuClassName = '', label = 'Menu' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useClickOutside(ref, close, open);
  return (
    <div className="dropdown" ref={ref}>
      {trigger({ open, toggle: () => setOpen((o) => !o), 'aria-expanded': open, 'aria-haspopup': 'true' })}
      {open && (
        <div className={`dropdown__menu ${menuClassName}`} style={align === 'left' ? { left: 0, right: 'auto' } : undefined} role="menu" aria-label={label}>
          {typeof children === 'function' ? children(close) : children}
        </div>
      )}
    </div>
  );
}
