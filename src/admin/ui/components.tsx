// The admin's building blocks (M2). Pages use these; none rewrites a button or a field of its own.
import { useId, useState, useSyncExternalStore, type ButtonHTMLAttributes, type InputHTMLAttributes,
  type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { getAdminToast, subscribeAdminToast } from './toast';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger';
  busy?: boolean;
};

export function AdminButton({ variant = 'primary', busy, disabled, children, className = '', type = 'button', ...rest }: ButtonProps) {
  return (
    <button type={type} className={`admin-btn ${variant} ${className}`} disabled={disabled || busy} aria-busy={busy || undefined} {...rest}>
      {busy && <span className="admin-spinner" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function Card({ children, className = '', title, actions }: { children: ReactNode; className?: string; title?: string; actions?: ReactNode }) {
  return (
    <section className={`admin-card ${className}`} aria-label={title}>
      {(title || actions) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <p className="admin-kicker">{title}</p>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description: string; actions?: ReactNode }) {
  return (
    <header className="admin-page-header">
      <div className="min-w-0">
        <h1 className="admin-big">{title}</h1>
        <p className="mt-2 max-w-2xl text-mute">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function EmptyState({ icon, text, action }: { icon?: ReactNode; text: string; action?: ReactNode }) {
  return (
    <div className="admin-empty">
      {icon && <div className="admin-empty-icon" aria-hidden="true">{icon}</div>}
      <p>{text}</p>
      {action}
    </div>
  );
}

/** A label above, help or an error below. The error replaces the help. */
export function Field({ label, help, error, children }: { label: string; help?: string; error?: string | null; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="admin-field">
      <label htmlFor={id}>{label}</label>
      {children(id)}
      {error ? <p className="admin-field-error" role="alert">{error}</p> : help ? <p className="admin-field-help">{help}</p> : null}
    </div>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input className="admin-input" {...props} />;
}

export function NumberInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input className="admin-input" type="number" inputMode="numeric" {...props} />;
}

export function TimeInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input className="admin-input" type="time" {...props} />;
}

export function Select({ children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className="admin-input" {...props}>{children}</select>;
}

export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className="admin-input min-h-24" {...props} />;
}

export function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange: (on: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} disabled={disabled} className="admin-toggle" onClick={() => onChange(!checked)}>
      <span className="admin-toggle-track"><span className="admin-toggle-dot" /></span>
      <span>{label}</span>
    </button>
  );
}

/** Asks in the page: "Delete Ferris wheel? This can't be undone." Never a browser dialog. */
export function ConfirmInline({ question, confirmLabel = 'Delete', onConfirm, children, busy }: {
  question: string; confirmLabel?: string; onConfirm: () => void; children: (ask: () => void) => ReactNode; busy?: boolean;
}) {
  const [asking, setAsking] = useState(false);
  if (!asking) return <>{children(() => setAsking(true))}</>;
  return (
    <div className="admin-confirm" role="alertdialog" aria-label={question}>
      <span>{question}</span>
      <AdminButton variant="danger" busy={busy} onClick={onConfirm}>{confirmLabel}</AdminButton>
      <AdminButton variant="secondary" onClick={() => setAsking(false)} disabled={busy}>Cancel</AdminButton>
    </div>
  );
}

export function AdminToast() {
  const message = useSyncExternalStore(subscribeAdminToast, getAdminToast);
  return (
    <div className="admin-toast-region" aria-live="polite">
      {message && <div key={message.id} className={`admin-toast ${message.tone}`}>{message.text}</div>}
    </div>
  );
}

/** Shown where a section's data would be, while it loads or when it can't. */
export function Status({ text }: { text: string }) {
  return <div className="admin-card text-mute" role="status">{text}</div>;
}
