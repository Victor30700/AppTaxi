import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '../../lib/cn';
import { Button } from '../atoms/Button';

export interface BackLinkProps {
  to: string;
  label: string;
  className?: string;
}

/**
 * Enlace de regreso superior unificado para vistas de formulario y detalle.
 */
export function BackLink({ to, label, className }: BackLinkProps) {
  return (
    <Link to={to} className="inline-flex">
      <Button
        variant="ghost"
        size="sm"
        leftIcon={<ArrowLeft className="h-4 w-4" />}
        className={cn(
          '-ml-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
          className,
        )}
      >
        {label}
      </Button>
    </Link>
  );
}
