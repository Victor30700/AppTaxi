import type { HTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

export type AccentPillTone =
  | 'lime'
  | 'periwinkle'
  | 'mint'
  | 'lavender'
  | 'primary';

export interface AccentPillProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: AccentPillTone;
}

const TONE_CLASSES: Record<AccentPillTone, string> = {
  lime: 'bg-[var(--accent-lime)] text-[var(--accent-lime-ink)]',
  periwinkle: 'bg-[var(--accent-periwinkle)] text-white',
  mint: 'bg-[var(--accent-mint)] text-[var(--accent-lime-ink)]',
  lavender: 'bg-[var(--accent-lavender)] text-white',
  primary: 'bg-[var(--action-primary-bg)] text-[var(--action-primary-ink)]',
};

/**
 * Píldora editorial de acento sólido para etiquetas de KPI y contadores.
 */
export function AccentPill({
  tone = 'lime',
  className,
  ...props
}: AccentPillProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
        TONE_CLASSES[tone],
        className,
      )}
      {...props}
    />
  );
}
