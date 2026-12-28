/** Shared Fluent 2 control styles, so every control has one look and height. */
export const ui = {
  card: 'rounded-lg border bg-card p-400 shadow-sm',
  heading: 'text-400 leading-400 font-semibold',
  label: 'text-200 leading-200 font-semibold',
  control:
    'h-800 w-full rounded-md border border-input border-b-muted-foreground bg-background px-300 text-300 focus:border-b-2 focus:border-b-primary focus:outline-none disabled:opacity-50',
  primaryButton:
    'h-800 self-start rounded-md bg-primary px-400 text-300 font-semibold text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground',
  secondaryButton:
    'h-800 self-start rounded-md border border-input bg-background px-400 text-300 font-semibold hover:bg-hover',
  link: 'self-start text-left text-300 text-brand-foreground hover:underline',
};
