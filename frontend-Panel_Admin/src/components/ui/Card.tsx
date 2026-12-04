import type { HTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

export type CardVariant = 'glass' | 'elevated' | 'warm';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
}

const VARIANT_CLASSES: Record<CardVariant, string> = {
  glass: 'glass-panel',
  elevated: 'glass-panel-elevated',
  warm: 'glass-panel-warm',
};

/**
 * Superficie translúcida estilo Apple Frosted Glass con borde hairline y destello especular superior.
 */
export function Card({
  variant = 'glass',
  className,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-[18px] transition-colors duration-200',
        VARIANT_CLASSES[variant],
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('flex flex-col gap-1 px-6 pt-5', className)}
      {...props}
    />
  );
}

export function CardTitle({
  className,
  ...props
}: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2
      className={cn(
        'text-[16px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]',
        className,
      )}
      {...props}
    />
  );
}

export function CardDescription({
  className,
  ...props
}: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn('text-[13.5px] leading-relaxed text-[var(--text-secondary)]', className)}
      {...props}
    />
  );
}

export function CardContent({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-6', className)} {...props} />;
}

export function CardFooter({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] px-6 py-4',
        className,
      )}
      {...props}
    />
  );
}
