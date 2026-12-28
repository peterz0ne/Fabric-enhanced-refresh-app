import type { ButtonHTMLAttributes, ReactNode } from 'react';

import { cn } from '@/lib/utils';

import { Spinner } from './Loading';

export const control =
  'h-8 w-full rounded-md border border-input border-b-input-accent bg-card px-300-nudge text-300 text-foreground focus-visible:border-b-primary focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:border-input disabled:bg-muted disabled:text-muted-foreground pointer-coarse:h-11 pointer-coarse:text-400';

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="flex flex-col gap-100">
      <span className="text-300">{label}</span>
      {children}
      {hint && <span className="text-200 text-muted-foreground">{hint}</span>}
    </label>
  );
}

export function Button({
  variant = 'secondary',
  className,
  busy = false,
  disabled,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary';
  busy?: boolean;
}) {
  return (
    <button
      type="button"
      className={cn(
        'inline-flex h-8 shrink-0 items-center justify-center gap-200 rounded-md border px-300 text-[length:var(--text-300)] font-semibold focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 pointer-coarse:h-11',
        variant === 'primary'
          ? 'border-primary bg-primary text-primary-foreground hover:opacity-90'
          : 'border-input bg-card text-card-foreground hover:bg-accent',
        className
      )}
      {...props}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
    >
      {busy && <Spinner />}
      {children}
    </button>
  );
}

export function Card({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-400 rounded-2xl border border-border bg-card p-400 text-card-foreground shadow-sm sm:p-500">
      <h2 className="font-heading text-400 font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  return children ? (
    <p role="alert" className="text-300 break-words text-destructive">
      {children}
    </p>
  ) : null;
}
