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
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/cn';

const MONTHS_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
] as const;

const MONTHS_SHORT_ES = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
] as const;

const WEEKDAYS_ES = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'] as const;

function parseIsoDate(iso?: string | null): Date | null {
  if (!iso) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const d = new Date(year, month - 1, day);
  if (
    Number.isNaN(d.getTime()) ||
    d.getFullYear() !== year ||
    d.getMonth() !== month - 1 ||
    d.getDate() !== day
  ) {
    return null;
  }
  return d;
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const y = String(year).padStart(4, '0');
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = MONTHS_SHORT_ES[date.getMonth()].toLowerCase();
  return `${day} ${month} ${date.getFullYear()}`;
}

type CalendarView = 'days' | 'months' | 'years';

export interface DatePickerProps {
  label?: string;
  value: string;
  onChange: (isoDate: string) => void;
  placeholder?: string;
  minDate?: string;
  maxDate?: string;
  defaultViewYear?: number;
  disabled?: boolean;
  error?: string;
  hint?: string;
  containerClassName?: string;
}

/**
 * Selector de fecha personalizado con estética Bento, navegación rápida de mes/año
 * (ideal para fechas de nacimiento y de ingreso) y soporte completo Claro/Oscuro.
 */
export function DatePicker({
  label,
  value,
  onChange,
  placeholder = 'Selecciona una fecha',
  minDate,
  maxDate,
  defaultViewYear,
  disabled = false,
  error,
  hint,
  containerClassName,
}: DatePickerProps) {
  const triggerId = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const selectedDate = useMemo(() => parseIsoDate(value), [value]);
  const minDateObj = useMemo(() => parseIsoDate(minDate), [minDate]);
  const maxDateObj = useMemo(() => parseIsoDate(maxDate), [maxDate]);

  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const [open, setOpen] = useState(false);
  const [popoverStyle, setPopoverStyle] = useState<CSSProperties | null>(null);
  const supportsPopover =
    typeof HTMLElement !== 'undefined' && 'popover' in HTMLElement.prototype;
  const [view, setView] = useState<CalendarView>('days');
  const [viewYear, setViewYear] = useState<number>(
    () =>
      selectedDate?.getFullYear() ??
      defaultViewYear ??
      maxDateObj?.getFullYear() ??
      today.getFullYear(),
  );
  const [viewMonth, setViewMonth] = useState<number>(
    () => selectedDate?.getMonth() ?? today.getMonth(),
  );

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const popoverWidth = Math.min(308, window.innerWidth - 16);
    const estimatedHeight = popoverRef.current?.offsetHeight || 360;
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUpward = spaceBelow < estimatedHeight + 12 && spaceAbove > spaceBelow;

    const left = Math.max(
      8,
      Math.min(rect.left, window.innerWidth - popoverWidth - 8),
    );

    if (openUpward) {
      setPopoverStyle({
        position: 'fixed',
        left,
        bottom: Math.max(8, window.innerHeight - rect.top + 6),
        width: popoverWidth,
        zIndex: 70,
      });
    } else {
      setPopoverStyle({
        position: 'fixed',
        left,
        top: Math.min(rect.bottom + 6, window.innerHeight - estimatedHeight - 8),
        width: popoverWidth,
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
  }, [open, view, updatePosition]);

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
      // Fallback silencioso si el navegador rechaza showPopover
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

  // Sincroniza el mes/año visible al abrir el calendario
  useEffect(() => {
    if (!open) {
      setView('days');
      return;
    }

    if (selectedDate) {
      setViewYear(selectedDate.getFullYear());
      setViewMonth(selectedDate.getMonth());
    } else if (defaultViewYear) {
      setViewYear(defaultViewYear);
    }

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
      }
    };

    window.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc, true);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc, true);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, selectedDate, defaultViewYear, updatePosition]);

  const isDateDisabled = (year: number, monthIndex: number, day: number) => {
    const d = new Date(year, monthIndex, day);
    if (minDateObj && d < minDateObj) return true;
    if (maxDateObj && d > maxDateObj) return true;
    return false;
  };

  const canSelectToday = !isDateDisabled(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );

  // Construye la grilla del mes (Lunes = 0 .. Domingo = 6)
  const calendarCells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const startWeekday = (firstOfMonth.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const cells: Array<{ day: number | null; iso: string | null }> = [];
    for (let i = 0; i < startWeekday; i++) {
      cells.push({ day: null, iso: null });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({ day, iso: toIsoDate(viewYear, viewMonth, day) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  // Rango de 12 años para la vista rápida de años
  const yearRangeStart = Math.floor(viewYear / 12) * 12;
  const yearOptions = useMemo(
    () => Array.from({ length: 12 }, (_, idx) => yearRangeStart + idx),
    [yearRangeStart],
  );

  const handlePrev = () => {
    if (view === 'years') {
      setViewYear((y) => y - 12);
    } else if (view === 'months') {
      setViewYear((y) => y - 1);
    } else {
      if (viewMonth === 0) {
        setViewMonth(11);
        setViewYear((y) => y - 1);
      } else {
        setViewMonth((m) => m - 1);
      }
    }
  };

  const handleNext = () => {
    if (view === 'years') {
      setViewYear((y) => y + 12);
    } else if (view === 'months') {
      setViewYear((y) => y + 1);
    } else {
      if (viewMonth === 11) {
        setViewMonth(0);
        setViewYear((y) => y + 1);
      } else {
        setViewMonth((m) => m + 1);
      }
    }
  };

  const handlePickDay = (day: number) => {
    if (isDateDisabled(viewYear, viewMonth, day)) return;
    onChange(toIsoDate(viewYear, viewMonth, day));
    setOpen(false);
  };

  const todayIso = toIsoDate(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );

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
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'flex h-[46px] w-full items-center gap-2.5 rounded-[14px] border bg-[var(--bg-input)] px-3.5 text-left text-base sm:text-[13.5px] transition-all cursor-pointer',
          error
            ? 'border-[var(--status-danger-border)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--status-danger-bg)]'
            : open
              ? 'border-[var(--action-primary-bg)] ring-2 ring-[var(--focus-ring)]'
              : 'border-[var(--border-input)] hover:border-[var(--border-strong)] focus-visible:border-[var(--action-primary-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]',
          disabled && 'cursor-not-allowed opacity-60',
        )}
      >
        <Calendar
          className={cn(
            'h-4 w-4 shrink-0 transition-colors',
            open ? 'text-[var(--text-primary)]' : 'text-[var(--text-tertiary)]',
          )}
          strokeWidth={1.75}
        />
        <span
          className={cn(
            'tabular-nums truncate',
            selectedDate
              ? 'font-medium text-[var(--text-primary)]'
              : 'text-[var(--text-tertiary)]',
          )}
        >
          {selectedDate ? formatDisplayDate(selectedDate) : placeholder}
        </span>
      </button>

      {open &&
        !disabled &&
        popoverStyle &&
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label={label ?? 'Selector de fecha'}
            {...(supportsPopover ? ({ popover: 'manual' } as Record<string, string>) : {})}
            style={popoverStyle}
            className="apptaxi-popover rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 shadow-[var(--modal-shadow)]"
          >
          {/* Cabecera del calendario */}
          <div className="mb-3 flex items-center justify-between gap-1">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Anterior"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-1">
              {view === 'years' ? (
                <span className="tabular-nums px-2 py-1 text-[13px] font-bold text-[var(--text-primary)]">
                  {yearRangeStart} – {yearRangeStart + 11}
                </span>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setView((v) => (v === 'months' ? 'days' : 'months'))
                    }
                    className={cn(
                      'rounded-full px-2.5 py-1 text-[13px] font-semibold transition-colors cursor-pointer',
                      view === 'months'
                        ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-ink)]'
                        : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]',
                    )}
                  >
                    {MONTHS_ES[viewMonth]}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setView((v) => (v === 'years' ? 'days' : 'years'))
                    }
                    className="tabular-nums rounded-full px-2.5 py-1 text-[13px] font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface-muted)] cursor-pointer"
                  >
                    {viewYear}
                  </button>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={handleNext}
              aria-label="Siguiente"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Vista de días */}
          {view === 'days' && (
            <>
              <div className="mb-1.5 grid grid-cols-7 gap-1 text-center">
                {WEEKDAYS_ES.map((wd) => (
                  <span
                    key={wd}
                    className="py-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--text-tertiary)]"
                  >
                    {wd}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {calendarCells.map((cell, idx) => {
                  if (!cell.day || !cell.iso) {
                    return <span key={`empty-${idx}`} className="h-9 w-9" />;
                  }

                  const isSelected = cell.iso === value;
                  const isToday = cell.iso === todayIso;
                  const isDisabled = isDateDisabled(
                    viewYear,
                    viewMonth,
                    cell.day,
                  );

                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => handlePickDay(cell.day!)}
                      className={cn(
                        'tabular-nums relative flex h-9 w-9 items-center justify-center rounded-full text-[13px] transition-all',
                        isDisabled
                          ? 'cursor-not-allowed text-[var(--text-tertiary)] opacity-35'
                          : isSelected
                            ? 'bg-[var(--action-primary-bg)] font-bold text-[var(--action-primary-ink)] shadow-sm cursor-pointer'
                            : isToday
                              ? 'border border-[var(--accent-periwinkle)] font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer'
                              : 'font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer',
                      )}
                    >
                      {cell.day}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {/* Vista rápida de meses */}
          {view === 'months' && (
            <div className="grid grid-cols-3 gap-1.5 py-1">
              {MONTHS_SHORT_ES.map((mLabel, mIdx) => {
                const isCurrent = mIdx === viewMonth;
                return (
                  <button
                    key={mLabel}
                    type="button"
                    onClick={() => {
                      setViewMonth(mIdx);
                      setView('days');
                    }}
                    className={cn(
                      'rounded-[12px] py-2.5 text-[13px] font-semibold transition-all cursor-pointer',
                      isCurrent
                        ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-ink)]'
                        : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]',
                    )}
                  >
                    {mLabel}
                  </button>
                );
              })}
            </div>
          )}

          {/* Vista rápida de años */}
          {view === 'years' && (
            <div className="grid grid-cols-3 gap-1.5 py-1">
              {yearOptions.map((yr) => {
                const isCurrent = yr === viewYear;
                const yrDisabled =
                  (minDateObj && yr < minDateObj.getFullYear()) ||
                  (maxDateObj && yr > maxDateObj.getFullYear());
                return (
                  <button
                    key={yr}
                    type="button"
                    disabled={Boolean(yrDisabled)}
                    onClick={() => {
                      setViewYear(yr);
                      setView('months');
                    }}
                    className={cn(
                      'tabular-nums rounded-[12px] py-2.5 text-[13px] font-semibold transition-all',
                      yrDisabled
                        ? 'cursor-not-allowed text-[var(--text-tertiary)] opacity-35'
                        : isCurrent
                          ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-ink)] cursor-pointer'
                          : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer',
                    )}
                  >
                    {yr}
                  </button>
                );
              })}
            </div>
          )}

          {/* Pie del calendario */}
          <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5">
            {canSelectToday ? (
              <button
                type="button"
                onClick={() => {
                  onChange(todayIso);
                  setOpen(false);
                }}
                className="rounded-full px-2.5 py-1 text-xs font-semibold text-[var(--accent-periwinkle)] transition-colors hover:bg-[var(--bg-surface-muted)] cursor-pointer"
              >
                Hoy
              </button>
            ) : (
              <span className="text-[11px] text-[var(--text-tertiary)]">
                Toca mes o año para saltar
              </span>
            )}
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              Cerrar
            </button>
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
