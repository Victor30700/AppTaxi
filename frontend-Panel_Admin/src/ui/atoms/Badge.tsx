import type { HTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

export type BadgeVariant =
  | 'success'
  | 'warning'
  | 'danger'
  | 'neutral'
  | 'brand'
  | 'info';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  showDot?: boolean;
}

const BADGE_CLASSES: Record<BadgeVariant, { pill: string; dot: string }> = {
  success: {
    pill: 'bg-[var(--badge-success-bg)] border-[var(--badge-success-border)] text-[var(--badge-success-text)]',
    dot: 'bg-[var(--badge-success-dot)]',
  },
  warning: {
    pill: 'bg-[var(--badge-warning-bg)] border-[var(--badge-warning-border)] text-[var(--badge-warning-text)]',
    dot: 'bg-[var(--badge-warning-dot)]',
  },
  danger: {
    pill: 'bg-[var(--badge-danger-bg)] border-[var(--badge-danger-border)] text-[var(--badge-danger-text)]',
    dot: 'bg-[var(--badge-danger-dot)]',
  },
  neutral: {
    pill: 'bg-[var(--badge-neutral-bg)] border-[var(--badge-neutral-border)] text-[var(--badge-neutral-text)]',
    dot: 'bg-[var(--badge-neutral-dot)]',
  },
  brand: {
    pill: 'bg-[var(--badge-brand-bg)] border-[var(--badge-brand-border)] text-[var(--badge-brand-text)]',
    dot: 'bg-[var(--badge-brand-dot)]',
  },
  info: {
    pill: 'bg-[var(--badge-info-bg)] border-[var(--badge-info-border)] text-[var(--badge-info-text)]',
    dot: 'bg-[var(--badge-info-dot)]',
  },
};

/**
 * Etiqueta semántica estilo Bento Editorial basada 100% en tokens CSS.
 */
export function Badge({
  variant = 'neutral',
  showDot = true,
  className,
  children,
  ...props
}: BadgeProps) {
  const styles = BADGE_CLASSES[variant];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-semibold leading-none tracking-[-0.01em] whitespace-nowrap',
        styles.pill,
        className,
      )}
      {...props}
    >
      {showDot && (
        <span
          aria-hidden="true"
          className={cn('h-1.5 w-1.5 shrink-0 rounded-full', styles.dot)}
        />
      )}
      {children}
    </span>
  );
}
