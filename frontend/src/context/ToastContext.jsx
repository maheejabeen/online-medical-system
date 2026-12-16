// Toast notifications: any component can call toast.success('Saved').
import { createContext, useCallback, useMemo, useRef, useState } from 'react';
import { CheckCircle2, CircleAlert, Info, X } from 'lucide-react';

export const ToastContext = createContext(null);

const ICONS = { success: CheckCircle2, error: CircleAlert, info: Info };

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const show = useCallback((type, message, title) => {
    idRef.current += 1;
    const id = idRef.current;
    setToasts((list) => [...list.slice(-3), { id, type, message, title }]); // keep max 4
    setTimeout(() => dismiss(id), type === 'error' ? 6000 : 4000);
    return id;
  }, [dismiss]);

  const toast = useMemo(() => ({
    success: (message, title) => show('success', message, title),
    error: (message, title) => show('error', message, title),
    info: (message, title) => show('info', message, title),
    dismiss,
  }), [show, dismiss]);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toast-region" role="region" aria-live="polite" aria-label="Notifications">
        {toasts.map(({ id, type, message, title }) => {
          const Icon = ICONS[type];
          return (
            <div key={id} className={`toast toast--${type}`} role={type === 'error' ? 'alert' : 'status'}>
              <Icon aria-hidden="true" />
              <div className="toast__body">
                {title && <strong>{title}</strong>}
                <span>{message}</span>
              </div>
              <button type="button" className="toast__close" onClick={() => dismiss(id)} aria-label="Close notification">
                <X size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
