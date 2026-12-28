import { LoaderCircle } from 'lucide-react';
import { useEffect, useState } from 'react';

export function Spinner() {
  return (
    <LoaderCircle
      aria-hidden
      className="icon-size-200 shrink-0 animate-spin motion-reduce:animate-none"
    />
  );
}

/**
 * For waits that can take a while. The services report no percentage, so the
 * bar only shows that work is going on, next to the time spent so far.
 */
const secondsSince = (start: number) =>
  Math.max(0, Math.floor((Date.now() - start) / 1000));

export function ProgressBar({
  label,
  since,
}: {
  label: string;
  /** When the work began, if that was before this bar appeared. */
  since?: string;
}) {
  const [start] = useState(() => (since ? Date.parse(since) : Date.now()));
  const [seconds, setSeconds] = useState(() => secondsSince(start));
  useEffect(() => {
    const timer = setInterval(() => setSeconds(secondsSince(start)), 1000);
    return () => clearInterval(timer);
  }, [start]);

  return (
    <div className="flex flex-col gap-100">
      <div className="flex justify-between text-200 text-muted-foreground">
        <span role="status">{label}</span>
        <span>{seconds} s</span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        className="h-100 overflow-hidden rounded-full bg-muted"
      >
        <div className="progress-slide h-full w-1/3 rounded-full bg-brand" />
      </div>
    </div>
  );
}
