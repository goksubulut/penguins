// Segmented control: a radio group of pills with a sliding thumb.
// Arrow keys move the selection (roving tabindex), like a native radio group.
import { motion } from 'framer-motion';
import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { MOTION } from '../theme';

export interface SegOption<T> {
  value: T;
  label: ReactNode;
  title?: string;
}

interface Props<T> {
  /** Accessible name; also shown as a caption when `caption` is set. */
  label: string;
  caption?: boolean;
  value: T;
  options: SegOption<T>[];
  onChange: (v: T) => void;
  size?: 'md' | 'sm';
  tone?: 'light' | 'dark';
  className?: string;
}

export function Segmented<T extends string | number>({
  label,
  caption,
  value,
  options,
  onChange,
  size = 'md',
  tone = 'light',
  className,
}: Props<T>) {
  const id = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const index = options.findIndex((o) => o.value === value);

  const onKey = (e: KeyboardEvent) => {
    const d =
      e.key === 'ArrowRight' || e.key === 'ArrowDown'
        ? 1
        : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
          ? -1
          : 0;
    if (!d) return;
    e.preventDefault();
    e.stopPropagation();
    const next = (Math.max(0, index) + d + options.length) % options.length;
    onChange(options[next].value);
    refs.current[next]?.focus();
  };

  return (
    <div className={`seg-field${className ? ` ${className}` : ''}`}>
      {caption && (
        <span className="seg-caption" id={`${id}-l`}>
          {label}
        </span>
      )}
      <div
        className={`seg seg-${size} seg-${tone}`}
        role="radiogroup"
        aria-label={caption ? undefined : label}
        aria-labelledby={caption ? `${id}-l` : undefined}
        onKeyDown={onKey}
      >
        {options.map((o, i) => {
          const on = o.value === value;
          return (
            <button
              key={String(o.value)}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={on || (index < 0 && i === 0) ? 0 : -1}
              title={o.title}
              className={on ? 'on' : ''}
              onClick={() => onChange(o.value)}
            >
              {on && (
                <motion.span
                  className="seg-thumb"
                  layoutId={`seg-${id}`}
                  transition={{ duration: MOTION.base, ease: MOTION.ease }}
                  aria-hidden
                />
              )}
              <span className="seg-text">{o.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
