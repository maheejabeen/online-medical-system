// Form atoms & molecules. Every control has a <label> linked with htmlFor/id,
// and errors are announced with aria-invalid + aria-describedby.
import { useId, useRef, useState } from 'react';
import { CircleAlert, Eye, EyeOff, Upload } from 'lucide-react';

export function FormError({ id, message }) {
  if (!message) return null;
  return <p className="field__error" id={id} role="alert"><CircleAlert size={13} aria-hidden="true" />{message}</p>;
}

// Molecule: label + control + hint + error
export function FormField({ label, required, hint, error, children, className = '', id: givenId }) {
  const autoId = useId();
  const id = givenId || autoId;
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(' ') || undefined;
  return (
    <div className={`field ${className}`}>
      {label && (
        <label className="field__label" htmlFor={id}>
          {label}{required && <span className="req" aria-hidden="true">*</span>}
        </label>
      )}
      {children({ id, 'aria-invalid': error ? 'true' : undefined, 'aria-describedby': describedBy, required })}
      {hint && !error && <p className="field__hint" id={hintId}>{hint}</p>}
      <FormError id={errorId} message={error} />
    </div>
  );
}

export function Input({ label, hint, error, required, className, icon: Icon, ...props }) {
  return (
    <FormField label={label} hint={hint} error={error} required={required} className={className} id={props.id}>
      {(a11y) => (Icon ? (
        <div className="input-group">
          <Icon className="input-group__icon" aria-hidden="true" />
          <input className="input" {...a11y} {...props} />
        </div>
      ) : <input className="input" {...a11y} {...props} />)}
    </FormField>
  );
}

export function Textarea({ label, hint, error, required, className, maxLength, value = '', ...props }) {
  return (
    <FormField label={label} hint={hint ?? (maxLength ? `${String(value).length}/${maxLength} characters` : undefined)} error={error} required={required} className={className}>
      {(a11y) => <textarea className="textarea" maxLength={maxLength} value={value} {...a11y} {...props} />}
    </FormField>
  );
}

export function Select({ label, hint, error, required, className, options = [], placeholder, ...props }) {
  return (
    <FormField label={label} hint={hint} error={error} required={required} className={className}>
      {(a11y) => (
        <select className="select" {...a11y} {...props}>
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((opt) => {
            const o = typeof opt === 'string' ? { value: opt, label: opt } : opt;
            return <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>;
          })}
        </select>
      )}
    </FormField>
  );
}

export function PasswordInput({ label = 'Password', error, hint, required, ...props }) {
  const [visible, setVisible] = useState(false);
  return (
    <FormField label={label} error={error} hint={hint} required={required}>
      {(a11y) => (
        <div className="input-group input-group--action">
          <input className="input" style={{ paddingLeft: 16 }} type={visible ? 'text' : 'password'} {...a11y} {...props} />
          <button type="button" className="btn btn--ghost btn--icon btn--sm input-group__action" onClick={() => setVisible((v) => !v)} aria-label={visible ? 'Hide password' : 'Show password'} aria-pressed={visible}>
            {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
          </button>
        </div>
      )}
    </FormField>
  );
}

export function Checkbox({ label, error, ...props }) {
  const id = useId();
  return (
    <div className="field">
      <label className="check" htmlFor={id}>
        <input type="checkbox" id={id} aria-invalid={error ? 'true' : undefined} aria-describedby={error ? `${id}-e` : undefined} {...props} />
        <span>{label}</span>
      </label>
      <FormError id={`${id}-e`} message={error} />
    </div>
  );
}

export function Switch({ label, description, ...props }) {
  const id = useId();
  return (
    <label className="switch row--between w-full" htmlFor={id} style={{ display: 'flex', justifyContent: 'space-between' }}>
      <span>
        <span className="fw-600" style={{ display: 'block' }}>{label}</span>
        {description && <span className="text-xs text-muted">{description}</span>}
      </span>
      <input type="checkbox" role="switch" id={id} {...props} />
      <span className="switch__track" aria-hidden="true" />
    </label>
  );
}

// Radio buttons shown as cards, grouped with fieldset + legend
export function RadioGroup({ legend, name, value, onChange, options, error, hideLegend = false }) {
  return (
    <fieldset className="radio-cards" aria-describedby={error ? `${name}-err` : undefined}>
      <legend className={hideLegend ? 'sr-only' : 'field__label mb-2'}>{legend}</legend>
      {options.map((opt) => {
        const Icon = opt.icon;
        return (
          <label key={opt.value} className="radio-card">
            <input type="radio" name={name} value={opt.value} checked={value === opt.value} onChange={onChange} disabled={opt.disabled} />
            {Icon && <span className="icon-chip"><Icon aria-hidden="true" /></span>}
            <span>
              <span className="fw-600" style={{ display: 'block' }}>{opt.label}</span>
              {opt.description && <span className="text-xs text-muted">{opt.description}</span>}
            </span>
          </label>
        );
      })}
      <FormError id={`${name}-err`} message={error} />
    </fieldset>
  );
}

// File upload UI (demonstration: file is not uploaded, only its details)
export function FileUpload({ label = 'Upload file', accept = '.pdf,.jpg,.jpeg,.png', maxSizeMb = 5, onFile, error, file }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState('');
  const id = useId();

  const pick = (selected) => {
    if (!selected) return;
    const allowed = accept.split(',').map((ext) => ext.trim().toLowerCase());
    const ext = `.${selected.name.split('.').pop().toLowerCase()}`;
    if (!allowed.includes(ext)) return setLocalError(`Allowed types: ${allowed.join(', ')}`);
    if (selected.size > maxSizeMb * 1024 * 1024) return setLocalError(`File must be smaller than ${maxSizeMb} MB`);
    setLocalError('');
    onFile(selected);
    return undefined;
  };

  return (
    <div className="field">
      <span className="field__label" id={`${id}-label`}>{label}</span>
      <div
        className={`dropzone ${dragging ? 'dropzone--active' : ''}`}
        role="button"
        tabIndex={0}
        aria-labelledby={`${id}-label`}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inputRef.current?.click(); } }}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); pick(e.dataTransfer.files[0]); }}
      >
        <Upload aria-hidden="true" />
        <strong>{file ? file.name : 'Click or drag a file here'}</strong>
        <span className="text-xs text-muted">PDF, JPG or PNG · max {maxSizeMb} MB</span>
        <input ref={inputRef} type="file" accept={accept} hidden onChange={(e) => pick(e.target.files[0])} />
      </div>
      <FormError message={localError || error} />
    </div>
  );
}
