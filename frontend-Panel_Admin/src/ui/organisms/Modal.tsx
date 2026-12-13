import { useEffect, useId, useRef, type ReactNode } from 'react';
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
 * Modal nativo basado en <dialog> con showModal(), top-layer, gestión automática de foco,
 * retorno de foco al invocador, ::backdrop y cierre por ESC / clic fuera (closedby="any" + fallback).
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  size = 'md',
  children,
}: ModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Sincroniza la prop `open` con el estado nativo top-layer de <dialog>
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Sincroniza cierre nativo (ESC, gesto atrás, closedby="any") y fallback de clic fuera para Safari
  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleNativeClose = () => {
      onCloseRef.current();
    };
    dialog.addEventListener('close', handleNativeClose);

    // Fallback de light-dismiss donde HTMLDialogElement.prototype.closedBy no existe (ej. Safari)
    const supportsClosedBy =
      typeof HTMLDialogElement !== 'undefined' &&
      'closedBy' in HTMLDialogElement.prototype;

    if (supportsClosedBy) {
      return () => {
        dialog.removeEventListener('close', handleNativeClose);
      };
    }

    let pressedOutside = false;
    const isPointerOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    const handlePointerDown = (e: PointerEvent) => {
      // Solo cuenta si el click fue directamente sobre el backdrop del dialog
      pressedOutside = e.target === dialog && isPointerOutside(e);
    };
    const handlePointerUp = (e: PointerEvent) => {
      if (pressedOutside && e.target === dialog && isPointerOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);
    return () => {
      dialog.removeEventListener('close', handleNativeClose);
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
      className={cn(
        'apptaxi-dialog glass-modal overflow-hidden rounded-[24px]',
        SIZE_CLASSES[size],
      )}
    >
      <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] px-6 py-5">
        <div>
          <h1
            id={titleId}
            className="text-[18px] font-bold tracking-[-0.02em] text-[var(--text-primary)]"
          >
            {title}
          </h1>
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
          className="glass-pill flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--text-secondary)] transition-transform hover:text-[var(--text-primary)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] cursor-pointer"
        >
          <X className="h-4 w-4" strokeWidth={1.9} />
        </button>
      </div>

      <div className="overflow-y-auto p-6">{children}</div>
    </dialog>
  );
}
