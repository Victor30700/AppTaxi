import { Clock, Moon, Plus } from 'lucide-react';
import { cn } from '../../../lib/cn';
import {
  WEEKDAY_SHORT_LABELS,
  toIsoDate,
  type CalendarDaySlotEntry,
} from '../lib/shift-calendar.utils';
import type { ShiftAssignmentView } from '../types/shift.types';

interface ShiftsWeekViewProps {
  days: Date[];
  todayIso: string;
  assignmentsByDay: Map<string, CalendarDaySlotEntry[]>;
  onSelectDay: (isoDate: string) => void;
  onSelectAssignment: (assignment: ShiftAssignmentView) => void;
}

export function ShiftsWeekView({
  days,
  todayIso,
  assignmentsByDay,
  onSelectDay,
  onSelectAssignment,
}: ShiftsWeekViewProps) {
  return (
    <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-7">
      {days.map((dateObj, idx) => {
        const iso = toIsoDate(dateObj);
        const isToday = iso === todayIso;
        const entries = assignmentsByDay.get(iso) ?? [];

        return (
          <div
            key={iso}
            className="flex min-h-[220px] flex-col gap-2.5 rounded-[18px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3"
          >
            <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                  {WEEKDAY_SHORT_LABELS[idx]}
                </span>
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
              </div>

              <button
                type="button"
                onClick={() => onSelectDay(iso)}
                title={`Asignar turno el ${iso}`}
                aria-label={`Asignar turno el ${iso}`}
                className="no-print flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-tertiary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
              </button>
            </div>

            {entries.length === 0 ? (
              <div className="flex flex-1 items-center justify-center text-center text-[11.5px] text-[var(--text-tertiary)]">
                Sin turnos
              </div>
            ) : (
              <div className="flex flex-1 flex-col gap-2">
                {entries.map(({ assignment, isContinuation }) => (
                  <button
                    key={`${assignment.id}-${isContinuation ? 'cont' : 'start'}`}
                    type="button"
                    onClick={() => onSelectAssignment(assignment)}
                    className={cn(
                      'flex flex-col gap-1 rounded-[12px] border p-2.5 text-left transition-all hover:brightness-95 cursor-pointer',
                      isContinuation
                        ? 'border-dashed border-[var(--border-strong)] bg-[var(--bg-surface-muted)]/70'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]',
                    )}
                    style={{
                      borderLeftWidth: '3.5px',
                      borderLeftColor: assignment.color,
                    }}
                  >
                    <span className="text-xs font-bold leading-snug text-[var(--text-primary)]">
                      {assignment.displayLabel}
                    </span>
                    <span className="tabular-nums inline-flex items-center gap-1 text-[11px] text-[var(--text-secondary)]">
                      {isContinuation ? (
                        <>
                          <Moon className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>Continúa hasta {assignment.endTime}</span>
                        </>
                      ) : (
                        <>
                          <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>
                            {assignment.startTime} – {assignment.endTime}
                          </span>
                        </>
                      )}
                    </span>
                    {!isContinuation && assignment.notes && (
                      <span className="line-clamp-2 text-[11px] text-[var(--text-tertiary)]">
                        {assignment.notes}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
