import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '../atoms/Button';
import { cn } from '../../lib/cn';

export interface CursorPaginationBarProps {
  /** Cantidad de elementos en la página actual */
  itemCount: number;
  /** Número de página 1-based calculado desde cursorHistory.length + 1 */
  pageNumber: number;
  /** Límite actual por página (25 | 50 | 100) */
  limit: number;
  /** Indica si el backend reportó pagination.hasMore === true */
  hasMore: boolean;
  /** Deshabilita botones durante fetches */
  isFetching?: boolean;
  onPrev: () => void;
  onNext: () => void;
  onLimitChange?: (nextLimit: number) => void;
}

const PAGE_SIZE_OPTIONS = [25, 50, 100] as const;

/**
 * Barra reutilizable de paginación por cursor para listados del panel.
 */
export function CursorPaginationBar({
  itemCount,
  pageNumber,
  limit,
  hasMore,
  isFetching = false,
  onPrev,
  onNext,
  onLimitChange,
}: CursorPaginationBarProps) {
  const canGoPrev = pageNumber > 1;
  if (!canGoPrev && !hasMore && itemCount === 0) return null;

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
      <div className="flex items-center gap-3 text-xs text-[var(--text-secondary)]">
        <span className="tabular-nums">
          Página <strong className="text-[var(--text-primary)]">{pageNumber}</strong> ·{' '}
          <strong className="text-[var(--text-primary)]">{itemCount}</strong> registro(s) en esta vista
        </span>

        {onLimitChange && (
          <div className="flex items-center gap-1">
            <span className="hidden text-[var(--text-tertiary)] sm:inline">Mostrar:</span>
            {PAGE_SIZE_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                disabled={isFetching}
                onClick={() => onLimitChange(opt)}
                className={cn(
                  'tabular-nums rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50',
                  limit === opt
                    ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-ink)]'
                    : 'glass-pill text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                )}
              >
                {opt}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={!canGoPrev || isFetching}
          onClick={onPrev}
          leftIcon={<ChevronLeft className="h-3.5 w-3.5" />}
        >
          Anterior
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={!hasMore || isFetching}
          onClick={onNext}
          rightIcon={<ChevronRight className="h-3.5 w-3.5" />}
        >
          Siguiente
        </Button>
      </div>
    </div>
  );
}
