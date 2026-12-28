import { Check, ChevronDown } from 'lucide-react';
import { useId, useRef, useState, type KeyboardEvent } from 'react';

import { cn } from '@/lib/utils';

import { Spinner } from './Loading';
import { control } from './ui';

export interface Option {
  value: string;
  label: string;
}

/** A dropdown whose filter box sits inside the opened list. */
export function Dropdown({
  label,
  hideLabel = false,
  hint,
  placeholder = 'Select…',
  options,
  value,
  disabled = false,
  loading = false,
  onChange,
}: {
  label: string;
  hideLabel?: boolean;
  hint?: string;
  placeholder?: string;
  options: Option[];
  value: string;
  disabled?: boolean;
  loading?: boolean;
  onChange: (value: string) => void;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('');
  const [active, setActive] = useState(0);

  const selected = options.find((option) => option.value === value);
  const needle = filter.trim().toLowerCase();
  const matches = options.filter((option) =>
    option.label.toLowerCase().includes(needle)
  );

  function show() {
    setFilter('');
    setActive(
      Math.max(
        0,
        options.findIndex((option) => option.value === value)
      )
    );
    setOpen(true);
    // On a phone the keyboard covers half the screen, so bring the list up.
    if (window.matchMedia?.('(pointer: coarse)').matches) {
      trigger.current?.scrollIntoView?.({ block: 'start' });
    }
  }

  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  function choose(next: string) {
    onChange(next);
    close();
  }

  function move(index: number) {
    const next = Math.min(Math.max(index, 0), matches.length - 1);
    setActive(next);
    document
      .getElementById(`${id}-${next}`)
      ?.scrollIntoView?.({ block: 'nearest' });
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown') move(active + 1);
    else if (event.key === 'ArrowUp') move(active - 1);
    else if (event.key === 'Enter') {
      if (matches[active]) choose(matches[active].value);
    } else if (event.key === 'Escape') close();
    else return;
    event.preventDefault();
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-100">
      <span
        id={`${id}-label`}
        className={cn('text-300', hideLabel && 'sr-only')}
      >
        {label}
      </span>
      <div
        className="relative"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setOpen(false);
          }
        }}
      >
        <button
          ref={trigger}
          type="button"
          className={cn(
            control,
            'flex items-center justify-between gap-200 text-left'
          )}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-labelledby={`${id}-label ${id}-value`}
          disabled={disabled || loading}
          aria-busy={loading || undefined}
          onClick={() => (open ? setOpen(false) : show())}
        >
          <span
            id={`${id}-value`}
            className={cn('truncate', !selected && 'text-muted-foreground')}
          >
            {selected?.label ?? placeholder}
          </span>
          {loading ? (
            <Spinner />
          ) : (
            <ChevronDown aria-hidden className="icon-size-200 shrink-0" />
          )}
        </button>
        {open && (
          // preventDefault keeps focus in the filter box while clicking.
          <div
            className="absolute top-full left-0 z-10 mt-100 flex w-full flex-col gap-100 rounded-lg border border-border bg-popover p-200 text-popover-foreground shadow-lg"
            onMouseDown={(event) => {
              if (!(event.target instanceof HTMLInputElement)) {
                event.preventDefault();
              }
            }}
          >
            <input
              autoFocus
              className={control}
              role="combobox"
              aria-label={`Search ${label}`}
              aria-expanded
              aria-controls={`${id}-list`}
              aria-activedescendant={
                matches[active] ? `${id}-${active}` : undefined
              }
              placeholder="Search…"
              value={filter}
              onChange={(event) => {
                setFilter(event.target.value);
                setActive(0);
              }}
              onKeyDown={onKeyDown}
            />
            <ul
              id={`${id}-list`}
              role="listbox"
              aria-label={label}
              className="max-h-64 overflow-y-auto max-sm:max-h-[35dvh]"
            >
              {matches.map((option, index) => (
                <li
                  key={option.value}
                  id={`${id}-${index}`}
                  role="option"
                  aria-selected={option.value === value}
                  className={cn(
                    'flex cursor-pointer items-center justify-between gap-200 rounded-md px-300 py-200 text-[length:var(--text-300)] pointer-coarse:min-h-11 pointer-coarse:text-[length:var(--text-400)]',
                    index === active && 'bg-accent text-accent-foreground',
                    option.value === value &&
                      'bg-highlight text-highlight-foreground'
                  )}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => choose(option.value)}
                >
                  <span className="break-words">{option.label}</span>
                  {option.value === value && (
                    <Check aria-hidden className="icon-size-200 shrink-0" />
                  )}
                </li>
              ))}
            </ul>
            {matches.length === 0 && (
              <p className="px-300 py-200 text-300 text-muted-foreground">
                No matches
              </p>
            )}
          </div>
        )}
      </div>
      {hint && <span className="text-200 text-muted-foreground">{hint}</span>}
    </div>
  );
}
