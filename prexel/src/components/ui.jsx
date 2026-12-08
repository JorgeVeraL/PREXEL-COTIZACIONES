import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { STATUS_LABEL } from '../modules/quotes/quoteModel.js';

export function Button({ variant = 'secondary', icon: Icon, children, className = '', iconOnly, ...p }) {
  return (
    <button type="button" className={`btn btn-${variant}${iconOnly ? ' btn-icon' : ''} ${className}`} {...p}>
      {Icon && <Icon size={iconOnly ? 18 : 17} aria-hidden="true" />}
      {children}
    </button>
  );
}

export function Field({ label, error, hint, optional, children, className = '' }) {
  const id = useId();
  const child = children.type ? { ...children, props: { ...children.props, id, 'aria-invalid': !!error || undefined, 'aria-describedby': error ? `${id}-e` : hint ? `${id}-h` : undefined } } : children;
  return (
    <div className={`field ${error ? 'has-error' : ''} ${className}`}>
      <label htmlFor={id}>{label}{optional && <span className="opt"> (opcional)</span>}</label>
      {child}
      {hint && !error && <p className="hint" id={`${id}-h`}>{hint}</p>}
      {error && <p className="error" id={`${id}-e`} role="alert">{error}</p>}
    </div>
  );
}

export function StatusBadge({ status }) {
  return <span className={`badge badge-${status}`}>{STATUS_LABEL[status]}</span>;
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <header className="page-header">
      <div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  );
}

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="empty">
      {Icon && <Icon size={34} strokeWidth={1.5} aria-hidden="true" />}
      <h2>{title}</h2>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

export function Modal({ title, onClose, children, footer, wide }) {
  const ref = useRef(null);
  useEffect(() => {
    const prev = document.activeElement;
    ref.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); prev?.focus?.(); };
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
        <div className="modal-head"><h2>{title}</h2><button className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Cerrar"><X size={18} /></button></div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}
