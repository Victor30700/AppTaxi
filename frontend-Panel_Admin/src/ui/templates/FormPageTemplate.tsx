import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';
import { BackLink } from '../molecules/BackLink';

export interface FormPageTemplateProps {
  backTo: string;
  backLabel: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * Plantilla estándar para pantallas de creación/edición Bento.
 */
export function FormPageTemplate({
  backTo,
  backLabel,
  title,
  description,
  actions,
  children,
  className,
}: FormPageTemplateProps) {
  return (
    <div
      className={cn(
        'mx-auto flex w-full max-w-[1160px] flex-col gap-6 pb-8',
        className,
      )}
    >
      <div className="flex flex-col gap-3">
        <div>
          <BackLink to={backTo} label={backLabel} />
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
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
        </div>
      </div>

      {children}
    </div>
  );
}
