import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../lib/cn';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
}

const SIZE_CLASSES = {
  sm: 'max-w-[440px]',
  md: 'max-w-[540px]',
  lg: 'max-w-[680px]',
} as const;

/**
 * Modal de cristal esmerilado con scrim oscurecido, cierre por ESC y clic fuera.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  size = 'md',
  children,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        style={{ backgroundColor: 'var(--modal-scrim)' }}
        className="fixed inset-0 backdrop-blur-[3px] transition-opacity"
      />

      <div
        className={cn(
          'glass-modal relative z-10 flex max-h-[90vh] w-full flex-col overflow-hidden rounded-[24px]',
          SIZE_CLASSES[size],
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] px-6 py-5">
          <div>
            <h2
              id="modal-title"
              className="text-[18px] font-bold tracking-[-0.02em] text-[var(--text-primary)]"
            >
              {title}
            </h2>
            {description && (
              <p className="mt-1 text-[13.5px] text-[var(--text-secondary)]">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="glass-pill flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--text-secondary)] transition-transform hover:text-[var(--text-primary)] active:scale-95 cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.9} />
          </button>
        </div>

        <div className="overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}
