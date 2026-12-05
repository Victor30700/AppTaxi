import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

export interface ListPageTemplateProps {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  kpis?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * Plantilla estándar para vistas de listado Bento (encabezado + KPIs + contenido).
 */
export function ListPageTemplate({
  title,
  description,
  actions,
  kpis,
  children,
  className,
}: ListPageTemplateProps) {
  return (
    <div className={cn('flex flex-col gap-6 pb-6', className)}>
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-[28px] font-bold tracking-[-0.03em] text-[var(--text-primary)]">
            {title}
          </h1>
          {description && (
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {description}
            </p>
          )}
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2.5">{actions}</div>
        )}
      </section>

      {kpis}
      {children}
    </div>
  );
}
