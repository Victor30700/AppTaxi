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
    pill: 'bg-[#8FD9BF]/32 border-[#8FD9BF]/65 text-[#0F5132] dark:bg-[#8FD9BF]/15 dark:border-[#8FD9BF]/30 dark:text-[#8FD9BF]',
    dot: 'bg-[#15803D] dark:bg-[#8FD9BF]',
  },
  warning: {
    pill: 'bg-[#DBF168]/55 border-[#C5DC4C] text-[#2F3A05] dark:bg-[#DBF168]/15 dark:border-[#DBF168]/30 dark:text-[#DBF168]',
    dot: 'bg-[#5B6F08] dark:bg-[#DBF168]',
  },
  danger: {
    pill: 'bg-[#FEE2E2] border-[#FECACA] text-[#991B1B] dark:bg-[#EF4444]/15 dark:border-[#EF4444]/30 dark:text-[#FCA5A5]',
    dot: 'bg-[#DC2626] dark:bg-[#F87171]',
  },
  neutral: {
    pill: 'bg-[#F1ECE2] border-black/8 text-[#3F3F46] dark:bg-white/[0.08] dark:border-white/12 dark:text-zinc-300',
    dot: 'bg-[#71717A] dark:bg-zinc-400',
  },
  brand: {
    pill: 'bg-[#DBF168] border-transparent text-[#0B0B0D]',
    dot: 'bg-[#0B0B0D]',
  },
  info: {
    pill: 'bg-[#688AF1]/16 border-[#688AF1]/35 text-[#2D4EC2] dark:bg-[#688AF1]/18 dark:border-[#688AF1]/35 dark:text-[#9FB7FF]',
    dot: 'bg-[#688AF1]',
  },
};

/**
 * Etiqueta semántica limpia estilo Bento Editorial, armonizada con la paleta oficial
 * (#DBF168, #688AF1, #8FD9BF, #F6F1E7, #0B0B0D) en Modo Claro y Oscuro.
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
