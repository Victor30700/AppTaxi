import type { HTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

export type BadgeVariant = 'success' | 'warning' | 'danger' | 'neutral' | 'brand';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  showDot?: boolean;
}

const BADGE_CLASSES: Record<BadgeVariant, { pill: string; dot: string }> = {
  success: {
    pill: 'bg-[var(--status-success-bg)] border-[var(--status-success-border)] text-[var(--status-success-text)]',
    dot: 'bg-[var(--status-success-dot)] shadow-[0_0_8px_var(--status-success-dot)]',
  },
  warning: {
    pill: 'bg-[var(--status-warning-bg)] border-[var(--status-warning-border)] text-[var(--status-warning-text)]',
    dot: 'bg-[var(--status-warning-dot)] shadow-[0_0_8px_var(--status-warning-dot)]',
  },
  danger: {
    pill: 'bg-[var(--status-danger-bg)] border-[var(--status-danger-border)] text-[var(--status-danger-text)]',
    dot: 'bg-[var(--status-danger-dot)] shadow-[0_0_8px_var(--status-danger-dot)]',
  },
  neutral: {
    pill: 'bg-[var(--status-neutral-bg)] border-[var(--status-neutral-border)] text-[var(--status-neutral-text)]',
    dot: 'bg-[var(--status-neutral-dot)]',
  },
  brand: {
    pill: 'bg-[var(--brand-yellow)] border-black/10 text-[var(--brand-yellow-ink)]',
    dot: 'bg-[var(--brand-yellow-ink)]',
  },
};

/**
 * Píldora semántica translúcida con borde tintado y punto indicador luminoso.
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
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold leading-none whitespace-nowrap backdrop-blur-md',
        styles.pill,
        className,
      )}
      {...props}
    >
      {showDot && (
        <span
          aria-hidden="true"
          className={cn('h-1.5 w-1.5 rounded-full shrink-0', styles.dot)}
        />
      )}
      {children}
    </span>
  );
}
