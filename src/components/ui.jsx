// =====================================================================
// Small reusable building blocks. Change a style here and it changes
// everywhere it's used.
// =====================================================================

import { Link } from 'react-router-dom';

// ---- Buttons ----
// variant: primary (orange, the main action on a screen), secondary
// (outlined), quiet (text only), danger (destructive actions).
const BUTTON_STYLES = {
  primary: 'bg-accent-fill text-white hover:brightness-110 border border-transparent',
  secondary: 'bg-paper text-ink border border-line hover:bg-panel',
  quiet: 'text-ink hover:bg-panel border border-transparent',
  danger: 'bg-paper text-bad border border-line hover:bg-panel',
};

export function Button({ variant = 'secondary', size = 'md', className = '', busy = false, children, ...props }) {
  const sizes = size === 'sm' ? 'px-3 py-1.5 text-sm' : 'px-4 py-2 text-[15px]';
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-[filter,background-color] disabled:opacity-50 disabled:cursor-not-allowed ${sizes} ${BUTTON_STYLES[variant]} ${className}`}
      disabled={busy || props.disabled}
      {...props}
    >
      {busy && <Spinner />}
      {children}
    </button>
  );
}

// Same look, but navigates (for links styled as buttons).
export function ButtonLink({ to, href, variant = 'secondary', className = '', children }) {
  const cls = `inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-[15px] font-medium ${BUTTON_STYLES[variant]} ${className}`;
  return href ? <a href={href} className={cls}>{children}</a> : <Link to={to} className={cls}>{children}</Link>;
}

export function Spinner() {
  return <span className="inline-block size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden="true" />;
}

// ---- On/off switch ----
export function Toggle({ checked, onChange, label, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50 ${checked ? 'bg-accent-fill' : 'bg-line'}`}
    >
      <span className={`inline-block size-5 rounded-full bg-white shadow-sm transition-transform ${checked ? 'translate-x-5.5' : 'translate-x-0.5'}`} />
    </button>
  );
}

// ---- Status badge for packs ----
const STATUS = {
  draft: ['Draft', 'text-muted border-line'],
  pending: ['Waiting for review', 'text-warn border-warn/40'],
  approved: ['Live', 'text-good border-good/40'],
  rejected: ['Changes requested', 'text-bad border-bad/40'],
};
export function StatusBadge({ status }) {
  const [label, cls] = STATUS[status] || [status, 'text-muted border-line'];
  return <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}>{label}</span>;
}

export function Badge({ children, tone = 'muted' }) {
  const tones = { muted: 'text-muted border-line', accent: 'text-accent-strong border-accent/40' };
  return <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

// ---- Messages (success / error / info), shown inline near the action ----
export function Notice({ tone = 'info', children, onClose }) {
  if (!children) return null;
  const tones = {
    info: 'border-line bg-panel text-ink',
    good: 'border-good/40 bg-good/5 text-ink',
    bad: 'border-bad/40 bg-bad/5 text-ink',
  };
  return (
    <div role={tone === 'bad' ? 'alert' : 'status'} className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-sm ${tones[tone]}`}>
      <div className="flex-1">{children}</div>
      {onClose && <button onClick={onClose} className="text-muted hover:text-ink" aria-label="Dismiss">✕</button>}
    </div>
  );
}

// ---- Form fields ----
export function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-sm text-muted">{hint}</span>}
    </label>
  );
}

export const inputClass = 'w-full rounded-lg border border-line bg-paper px-3 py-2 text-[15px] placeholder:text-muted/70 focus:border-accent focus:outline-none';

// ---- Page and section headings ----
export function PageHeader({ title, children, actions }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
        {children && <p className="mt-2 max-w-2xl text-muted">{children}</p>}
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </header>
  );
}

export function Section({ title, description, actions, children, className = '' }) {
  return (
    <section className={`mt-12 first:mt-0 ${className}`}>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-line pb-3">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight">{title}</h2>
          {description && <p className="mt-1 text-sm text-muted">{description}</p>}
        </div>
        {actions && <div className="flex gap-2">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

export function Empty({ children }) {
  return <p className="rounded-lg border border-dashed border-line px-4 py-8 text-center text-muted">{children}</p>;
}

export function Loading() {
  return <p className="flex items-center gap-2 py-8 text-muted"><Spinner /> Loading…</p>;
}
