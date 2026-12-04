import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Check, ChevronDown, Loader2, Search, X } from 'lucide-react';
import { cn } from '../../lib/cn';

export interface AsyncComboboxItem {
  id: string;
  label: string;
  sublabel?: string;
}

export interface AsyncComboboxProps<T extends AsyncComboboxItem> {
  label?: string;
  hint?: string;
  error?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  value: string | null;
  selectedItem?: T | null;
  items: T[];
  isLoading?: boolean;
  disabled?: boolean;
  searchValue: string;
  onSearchChange: (nextSearch: string) => void;
  onSelect: (item: T | null) => void;
  renderItem?: (item: T, isSelected: boolean) => ReactNode;
  footerAction?: ReactNode;
  className?: string;
}

/**
 * Selector desplegable Apple Glass con búsqueda asíncrona server-side y limpieza rápida.
 */
export function AsyncCombobox<T extends AsyncComboboxItem>({
  label,
  hint,
  error,
  placeholder = 'Seleccionar...',
  searchPlaceholder = 'Buscar...',
  emptyMessage = 'Sin resultados disponibles.',
  value,
  selectedItem,
  items,
  isLoading = false,
  disabled = false,
  searchValue,
  onSearchChange,
  onSelect,
  renderItem,
  footerAction,
  className,
}: AsyncComboboxProps<T>) {
  const generatedId = useId();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [open, setOpen] = useState(false);

  const resolvedSelected =
    selectedItem ?? items.find((item) => item.id === value) ?? null;

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };

    window.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    const focusTimer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 30);

    return () => {
      window.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
      window.clearTimeout(focusTimer);
    };
  }, [open]);

  return (
    <div ref={containerRef} className={cn('relative flex flex-col gap-1.5', className)}>
      {label && (
        <label
          htmlFor={generatedId}
          className="text-[13px] font-medium text-[var(--text-primary)]"
        >
          {label}
        </label>
      )}

      <div className="relative">
        <button
          id={generatedId}
          type="button"
          disabled={disabled}
          aria-expanded={open}
          aria-haspopup="listbox"
          onClick={() => setOpen((prev) => !prev)}
          className={cn(
            'flex min-h-[44px] w-full items-center justify-between gap-2 rounded-[12px] border px-3.5 py-2 text-left text-sm backdrop-blur-md transition-[border-color,background-color,box-shadow] duration-150 focus:outline-none',
            disabled
              ? 'cursor-not-allowed border-[var(--border-subtle)] bg-[var(--bg-input-disabled)] text-[var(--text-tertiary)]'
              : 'cursor-pointer border-[var(--border-input)] bg-[var(--bg-input)] hover:border-[var(--glass-border-strong)] focus:border-[var(--brand-yellow)] focus:ring-2 focus:ring-[var(--focus-ring)]',
            error &&
              !disabled &&
              'border-[var(--status-danger-dot)] focus:border-[var(--status-danger-dot)]',
          )}
        >
          <span className="min-w-0 flex-1">
            {resolvedSelected ? (
              <span className="block truncate font-medium text-[var(--text-primary)]">
                {resolvedSelected.label}
                {resolvedSelected.sublabel && (
                  <span className="ml-2 text-xs font-normal text-[var(--text-secondary)]">
                    {resolvedSelected.sublabel}
                  </span>
                )}
              </span>
            ) : (
              <span className="block truncate text-[var(--text-tertiary)]">
                {placeholder}
              </span>
            )}
          </span>

          <span className="flex shrink-0 items-center gap-1">
            {value && !disabled && (
              <span
                role="button"
                tabIndex={-1}
                aria-label="Limpiar selección"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(null);
                  onSearchChange('');
                }}
                className="flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-tertiary)] hover:bg-[var(--glass-pill-bg)] hover:text-[var(--text-primary)]"
              >
                <X className="h-3.5 w-3.5" />
              </span>
            )}
            <ChevronDown
              className={cn(
                'h-4 w-4 text-[var(--text-tertiary)] transition-transform duration-200',
                open && 'rotate-180',
              )}
              strokeWidth={1.75}
            />
          </span>
        </button>

        {open && !disabled && (
          <div
            role="listbox"
            className="glass-panel-elevated absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-[16px] p-2"
          >
            <div className="relative mb-2 flex items-center">
              <Search
                className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[var(--text-tertiary)]"
                strokeWidth={1.75}
              />
              <input
                ref={searchInputRef}
                type="text"
                value={searchValue}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                className="h-9 w-full rounded-[10px] border border-[var(--border-input)] bg-[var(--bg-input)] pl-9 pr-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:border-[var(--brand-yellow)] focus:outline-none"
              />
              {isLoading && (
                <Loader2 className="absolute right-2.5 h-3.5 w-3.5 animate-spin text-[var(--brand-yellow)]" />
              )}
            </div>

            <div className="max-h-56 overflow-y-auto">
              {isLoading && items.length === 0 ? (
                <div className="flex items-center justify-center gap-2 py-6 text-xs text-[var(--text-secondary)]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--brand-yellow)]" />
                  Buscando...
                </div>
              ) : items.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--text-secondary)]">
                  {emptyMessage}
                </p>
              ) : (
                <div className="flex flex-col gap-0.5">
                  {items.map((item) => {
                    const isSelected = item.id === value;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          onSelect(item);
                          setOpen(false);
                        }}
                        className={cn(
                          'flex w-full items-center justify-between gap-2 rounded-[10px] px-3 py-2 text-left text-xs transition-colors cursor-pointer',
                          isSelected
                            ? 'bg-[var(--brand-yellow)]/16 text-[var(--text-primary)]'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--glass-pill-hover)] hover:text-[var(--text-primary)]',
                        )}
                      >
                        <div className="min-w-0 flex-1">
                          {renderItem ? (
                            renderItem(item, isSelected)
                          ) : (
                            <>
                              <p className="truncate font-semibold text-[var(--text-primary)]">
                                {item.label}
                              </p>
                              {item.sublabel && (
                                <p className="truncate text-[11px] text-[var(--text-secondary)]">
                                  {item.sublabel}
                                </p>
                              )}
                            </>
                          )}
                        </div>
                        {isSelected && (
                          <Check className="h-4 w-4 shrink-0 text-[var(--brand-yellow)]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {footerAction && (
              <div className="mt-2 border-t border-[var(--border-subtle)] pt-2">
                {footerAction}
              </div>
            )}
          </div>
        )}
      </div>

      {error ? (
        <p role="alert" className="text-xs font-medium text-[var(--status-danger-text)]">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-[var(--text-secondary)]">{hint}</p>
      )}
    </div>
  );
}
