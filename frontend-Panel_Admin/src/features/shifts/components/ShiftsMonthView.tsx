import { Moon, Plus } from 'lucide-react';
import { cn } from '../../../lib/cn';
import {
  WEEKDAY_SHORT_LABELS,
  toIsoDate,
  type CalendarDaySlotEntry,
} from '../lib/shift-calendar.utils';
import type { ShiftAssignmentView } from '../types/shift.types';

interface ShiftsMonthViewProps {
  days: Date[];
  anchorMonth: number;
  todayIso: string;
  assignmentsByDay: Map<string, CalendarDaySlotEntry[]>;
  onSelectDay: (isoDate: string) => void;
  onSelectAssignment: (assignment: ShiftAssignmentView) => void;
}

export function ShiftsMonthView({
  days,
  anchorMonth,
  todayIso,
  assignmentsByDay,
  onSelectDay,
  onSelectAssignment,
}: ShiftsMonthViewProps) {
  return (
    <div className="overflow-x-auto">
      <div className="min-w-[740px]">
        {/* Cabecera de días */}
        <div className="mb-2 grid grid-cols-7 gap-2">
          {WEEKDAY_SHORT_LABELS.map((dayName) => (
            <div
              key={dayName}
              className="px-2 py-1 text-center text-[11.5px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]"
            >
              {dayName}
            </div>
          ))}
        </div>

        {/* Grilla mensual */}
        <div className="grid grid-cols-7 gap-2">
          {days.map((dateObj) => {
            const iso = toIsoDate(dateObj);
            const isCurrentMonth = dateObj.getMonth() === anchorMonth;
            const isToday = iso === todayIso;
            const entries = assignmentsByDay.get(iso) ?? [];

            return (
              <div
                key={iso}
                className={cn(
                  'group flex min-h-[124px] flex-col gap-1.5 rounded-[16px] border p-2 transition-colors',
                  isCurrentMonth
                    ? 'border-[var(--border-subtle)] bg-[var(--bg-card)]'
                    : 'border-[var(--border-subtle)]/60 bg-[var(--bg-surface-muted)]/60 opacity-65',
                )}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={cn(
                      'tabular-nums inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-bold',
                      isToday
                        ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-ink)]'
                        : 'text-[var(--text-primary)]',
                    )}
                  >
                    {dateObj.getDate()}
                  </span>

                  <button
                    type="button"
                    onClick={() => onSelectDay(iso)}
                    title={`Asignar turno el ${iso}`}
                    aria-label={`Asignar turno el ${iso}`}
                    className="no-print flex h-6 w-6 items-center justify-center rounded-full text-[var(--text-tertiary)] opacity-0 transition-opacity hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] focus-visible:opacity-100 group-hover:opacity-100 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                  </button>
                </div>

                <div className="flex flex-1 flex-col gap-1">
                  {entries.map(({ assignment, isContinuation }) => (
                    <button
                      key={`${assignment.id}-${isContinuation ? 'cont' : 'start'}`}
                      type="button"
                      onClick={() => onSelectAssignment(assignment)}
                      title={`${assignment.displayLabel} (${assignment.startTime} – ${assignment.endTime})${assignment.notes ? ` · ${assignment.notes}` : ''}`}
                      className={cn(
                        'flex w-full items-center gap-1.5 rounded-[9px] border px-2 py-1 text-left text-[11px] font-semibold leading-tight transition-all hover:brightness-95 cursor-pointer',
                        isContinuation
                          ? 'border-dashed border-[var(--border-strong)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-primary)]',
                      )}
                      style={{
                        borderLeftWidth: '3px',
                        borderLeftColor: assignment.color,
                      }}
                    >
                      {isContinuation && (
                        <Moon
                          className="h-2.5 w-2.5 shrink-0 text-[var(--text-tertiary)]"
                          aria-hidden="true"
                        />
                      )}
                      <span className="truncate">
                        {isContinuation
                          ? `↳ ${assignment.displayLabel} (hasta ${assignment.endTime})`
                          : assignment.displayLabel}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
