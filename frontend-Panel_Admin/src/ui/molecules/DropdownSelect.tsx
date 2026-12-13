import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Loader2, Search, X } from 'lucide-react';
import { cn } from '../../lib/cn';

export interface DropdownSelectOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface DropdownSelectProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  options: DropdownSelectOption[];
  placeholder?: string;
  emptyMessage?: string;
  searchPlaceholder?: string;
  searchable?: boolean;
  clearable?: boolean;
  clearLabel?: string;
  disabled?: boolean;
  isLoading?: boolean;
  error?: string;
  hint?: string;
  containerClassName?: string;
  triggerClassName?: string;
  ariaLabel?: string;
}

/**
 * Selector desplegable personalizado con estética Bento, búsqueda opcional y soporte completo Claro/Oscuro.
 */
export function DropdownSelect({
  label,
  value,
  onChange,
  options,
  placeholder = 'Selecciona una opción',
  emptyMessage = 'Sin opciones disponibles',
  searchPlaceholder = 'Buscar...',
  searchable,
  clearable = false,
  clearLabel,
  disabled = false,
  isLoading = false,
  error,
  hint,
  containerClassName,
  triggerClassName,
  ariaLabel,
}: DropdownSelectProps) {
  const triggerId = useId();
  const listboxId = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const [popoverStyle, setPopoverStyle] = useState<CSSProperties | null>(null);
  const supportsPopover =
    typeof HTMLElement !== 'undefined' && 'popover' in HTMLElement.prototype;

  const showSearch = searchable ?? options.length >= 6;
  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value],
  );

  const filteredOptions = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(normalized) ||
        opt.description?.toLowerCase().includes(normalized),
    );
  }, [options, query]);

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const estimatedHeight = popoverRef.current?.offsetHeight || 280;
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUpward = spaceBelow < Math.min(estimatedHeight + 12, 260) && spaceAbove > spaceBelow;
    const width = Math.min(rect.width, window.innerWidth - 16);
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));

    if (openUpward) {
      setPopoverStyle({
        position: 'fixed',
        left,
        bottom: Math.max(8, window.innerHeight - rect.top + 6),
        width,
        zIndex: 70,
      });
    } else {
      setPopoverStyle({
        position: 'fixed',
        left,
        top: rect.bottom + 6,
        width,
        zIndex: 70,
      });
    }
  }, []);

  useLayoutEffect(() => {
    if (!open) {
      setPopoverStyle(null);
      return;
    }
    updatePosition();
  }, [open, updatePosition]);

  // Promueve al top-layer nativo cuando Popover API está disponible (se pinta sobre <dialog>)
  useLayoutEffect(() => {
    const el = popoverRef.current as (HTMLDivElement & {
      showPopover?: () => void;
      hidePopover?: () => void;
    }) | null;
    if (!open || !popoverStyle || !el || !supportsPopover) return;
    try {
      if (!el.matches(':popover-open')) {
        el.showPopover?.();
      }
    } catch {
      // noop
    }
    return () => {
      try {
        if (el.matches(':popover-open')) {
          el.hidePopover?.();
        }
      } catch {
        // noop
      }
    };
  }, [open, popoverStyle, supportsPopover]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setActiveIndex(-1);
      return;
    }

    const selectedIdx = filteredOptions.findIndex(
      (opt) => opt.value === value && !opt.disabled,
    );
    const firstEnabledIdx = filteredOptions.findIndex((opt) => !opt.disabled);
    setActiveIndex(selectedIdx >= 0 ? selectedIdx : firstEnabledIdx);
  }, [open, filteredOptions, value]);

  useEffect(() => {
    if (!open || activeIndex < 0) return;
    const activeEl = popoverRef.current?.querySelector<HTMLElement>(
      `[data-option-index="${activeIndex}"]`,
    );
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex]);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        rootRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    window.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc, true);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    if (showSearch) {
      requestAnimationFrame(() => searchInputRef.current?.focus());
    }

    return () => {
      window.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc, true);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, showSearch, updatePosition]);

  const moveActive = (delta: 1 | -1) => {
    const len = filteredOptions.length;
    if (len === 0) return;
    let next = activeIndex;
    for (let i = 0; i < len; i += 1) {
      next = (next + delta + len) % len;
      if (!filteredOptions[next]?.disabled) {
        setActiveIndex(next);
        return;
      }
    }
  };

  const handleNavigationKeyDown = (event: React.KeyboardEvent) => {
    if (disabled || isLoading) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        moveActive(1);
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        moveActive(-1);
      }
    } else if (event.key === 'Home' && open) {
      event.preventDefault();
      const first = filteredOptions.findIndex((opt) => !opt.disabled);
      if (first >= 0) setActiveIndex(first);
    } else if (event.key === 'End' && open) {
      event.preventDefault();
      for (let i = filteredOptions.length - 1; i >= 0; i -= 1) {
        if (!filteredOptions[i]?.disabled) {
          setActiveIndex(i);
          break;
        }
      }
    } else if (event.key === 'Enter' && open) {
      const nativeEvent = event.nativeEvent as KeyboardEvent;
      if (nativeEvent.isComposing || event.keyCode === 229) return;
      const candidate = filteredOptions[activeIndex];
      if (candidate && !candidate.disabled) {
        event.preventDefault();
        handleSelect(candidate.value);
        triggerRef.current?.focus();
      }
    }
  };

  const handleSelect = (nextValue: string) => {
    onChange(nextValue);
    setOpen(false);
  };

  return (
    <div
      ref={rootRef}
      className={cn('relative flex flex-col gap-1.5', containerClassName)}
    >
      {label && (
        <label
          htmlFor={triggerId}
          className="text-[13px] font-medium text-[var(--text-primary)]"
        >
          {label}
        </label>
      )}

      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        disabled={disabled || isLoading}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-activedescendant={
          open && activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined
        }
        aria-label={ariaLabel ?? label}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={handleNavigationKeyDown}
        className={cn(
          'flex h-[46px] w-full items-center justify-between gap-2 rounded-[14px] border bg-[var(--bg-input)] px-3.5 text-left text-base sm:text-[13.5px] transition-all cursor-pointer',
          error
            ? 'border-[var(--status-danger-border)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--status-danger-bg)]'
            : open
              ? 'border-[var(--action-primary-bg)] ring-2 ring-[var(--focus-ring)]'
              : 'border-[var(--border-input)] hover:border-[var(--border-strong)] focus-visible:border-[var(--action-primary-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]',
          (disabled || isLoading) && 'cursor-not-allowed opacity-60',
          triggerClassName,
        )}
      >
        <span
          className={cn(
            'truncate',
            selectedOption
              ? 'font-medium text-[var(--text-primary)]'
              : 'text-[var(--text-tertiary)]',
          )}
        >
          {isLoading
            ? 'Cargando...'
            : (selectedOption?.label ?? placeholder)}
        </span>

        <span className="flex shrink-0 items-center gap-1 text-[var(--text-tertiary)]">
          {clearable && value && !disabled && !isLoading && (
            <span
              role="button"
              tabIndex={-1}
              aria-label="Limpiar selección"
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
              }}
              className="flex h-5 w-5 items-center justify-center rounded-full hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ChevronDown
              className={cn(
                'h-4 w-4 transition-transform duration-200',
                open && 'rotate-180 text-[var(--text-primary)]',
              )}
            />
          )}
        </span>
      </button>

      {open &&
        !disabled &&
        popoverStyle &&
        createPortal(
          <div
            ref={popoverRef}
            id={listboxId}
            role="listbox"
            {...(supportsPopover ? ({ popover: 'manual' } as Record<string, string>) : {})}
            style={popoverStyle}
            className="apptaxi-popover overflow-hidden rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1.5 shadow-[var(--modal-shadow)]"
          >
            {showSearch && (
              <div className="relative mb-1.5 px-0.5">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-tertiary)]" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleNavigationKeyDown}
                  placeholder={searchPlaceholder}
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  className="h-9 w-full rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] pl-8 pr-3 text-base sm:text-xs text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:border-[var(--action-primary-bg)] focus:outline-none"
                />
              </div>
            )}

          <div className="max-h-60 overflow-y-auto">
            {clearable && !query.trim() && (
              <button
                type="button"
                role="option"
                aria-selected={value === ''}
                onClick={() => handleSelect('')}
                className={cn(
                  'flex w-full items-center justify-between gap-2 rounded-[10px] px-3 py-2 text-left text-[13px] transition-colors cursor-pointer',
                  value === ''
                    ? 'bg-[var(--bg-surface-muted)] font-semibold text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]',
                )}
              >
                <span className="truncate">{clearLabel ?? placeholder}</span>
                {value === '' && (
                  <Check className="h-3.5 w-3.5 shrink-0 text-[var(--text-primary)]" />
                )}
              </button>
            )}

            {filteredOptions.length === 0 ? (
              <p className="px-3 py-4 text-center text-xs text-[var(--text-tertiary)]">
                {emptyMessage}
              </p>
            ) : (
              filteredOptions.map((option, idx) => {
                const isSelected = option.value === value;
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={option.value}
                    id={`${listboxId}-opt-${idx}`}
                    data-option-index={idx}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={option.disabled}
                    onMouseEnter={() => {
                      if (!option.disabled) setActiveIndex(idx);
                    }}
                    onClick={() => handleSelect(option.value)}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-[10px] px-3 py-2 text-left text-[13px] transition-colors cursor-pointer',
                      option.disabled
                        ? 'cursor-not-allowed opacity-45'
                        : isSelected
                          ? 'bg-[var(--action-primary-bg)] font-semibold text-[var(--action-primary-ink)]'
                          : isActive
                            ? 'bg-[var(--bg-surface-muted)] text-[var(--text-primary)]'
                            : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]',
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block truncate">{option.label}</span>
                      {option.description && (
                        <span
                          className={cn(
                            'block truncate text-[11px]',
                            isSelected
                              ? 'opacity-80'
                              : 'text-[var(--text-tertiary)]',
                          )}
                        >
                          {option.description}
                        </span>
                      )}
                    </span>
                    {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>,
        triggerRef.current?.closest('dialog') ?? document.body,
      )}

      {error ? (
        <p
          role="alert"
          className="text-xs font-medium text-[var(--status-danger-text)]"
        >
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-[var(--text-tertiary)]">{hint}</p>
      ) : null}
    </div>
  );
}
