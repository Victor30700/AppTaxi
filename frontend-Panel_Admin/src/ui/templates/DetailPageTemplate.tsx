import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';
import { BackLink } from '../molecules/BackLink';

export interface DetailPageTemplateProps {
  backTo: string;
  backLabel: string;
  header?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * Plantilla estándar para fichas y pantallas de detalle/revisión Bento.
 */
export function DetailPageTemplate({
  backTo,
  backLabel,
  header,
  children,
  className,
}: DetailPageTemplateProps) {
  return (
    <div className={cn('flex flex-col gap-6 pb-8', className)}>
      <div className="flex flex-col gap-3">
        <div className="no-print">
          <BackLink to={backTo} label={backLabel} />
        </div>
        {header}
      </div>

      {children}
    </div>
  );
}
