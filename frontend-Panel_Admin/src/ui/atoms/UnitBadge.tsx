import type { HTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

export type UnitBadgeSize = 'sm' | 'md' | 'lg';
export type UnitBadgeTone = 'obsidian' | 'lime';

export interface UnitBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  unitNumber: number | string;
  size?: UnitBadgeSize;
  tone?: UnitBadgeTone;
}

const SIZE_CLASSES: Record<UnitBadgeSize, string> = {
  sm: 'h-7 min-w-[40px] rounded-[9px] px-2 text-xs',
  md: 'h-9 min-w-[54px] rounded-[11px] px-2.5 text-sm',
  lg: 'h-12 min-w-[62px] rounded-[14px] px-3 text-lg',
};

const TONE_CLASSES: Record<UnitBadgeTone, string> = {
  obsidian: 'bg-[var(--anchor-surface-bg)] text-[var(--anchor-surface-ink)]',
  lime: 'bg-[var(--accent-lime)] text-[var(--accent-lime-ink)]',
};

/**
 * Distintivo numérico de móvil (#15, #42) con contraste editorial.
 */
export function UnitBadge({
  unitNumber,
  size = 'md',
  tone = 'obsidian',
  className,
  ...props
}: UnitBadgeProps) {
  const formatted =
    typeof unitNumber === 'number' || !String(unitNumber).startsWith('#')
      ? `#${unitNumber}`
      : unitNumber;

  return (
    <span
      className={cn(
        'tabular-nums inline-flex shrink-0 items-center justify-center font-bold',
        SIZE_CLASSES[size],
        TONE_CLASSES[tone],
        className,
      )}
      {...props}
    >
      {formatted}
    </span>
  );
}
