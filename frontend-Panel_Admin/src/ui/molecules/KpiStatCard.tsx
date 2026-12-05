import type { ReactNode } from 'react';
import { Card, CardContent, type CardVariant } from '../atoms/Card';

export interface KpiStatCardProps {
  label: string;
  value: ReactNode;
  sublabel?: string;
  topRight?: ReactNode;
  variant?: CardVariant;
  className?: string;
}

/**
 * Tarjeta métrica Bento para la franja superior de módulos y dashboard.
 */
export function KpiStatCard({
  label,
  value,
  sublabel,
  topRight,
  variant = 'glass',
  className,
}: KpiStatCardProps) {
  return (
    <Card variant={variant} className={className}>
      <CardContent className="p-5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[13px] font-medium text-[var(--text-secondary)]">
            {label}
          </p>
          {topRight}
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="tabular-nums text-[30px] font-bold tracking-[-0.03em] text-[var(--text-primary)]">
            {value}
          </span>
          {sublabel && (
            <span className="text-xs text-[var(--text-tertiary)]">
              {sublabel}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
