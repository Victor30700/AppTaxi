import { CalendarDays, Clock, Moon, Plus } from 'lucide-react';
import { formatDateBo } from '../../../lib/formatters';
import { Button } from '../../../ui';
import { formatLongDateEs } from '../lib/shift-calendar.utils';
import type { ShiftAssignmentView } from '../types/shift.types';

interface ShiftsAgendaViewProps {
  assignments: ShiftAssignmentView[];
  onSelectDay: (isoDate: string) => void;
  onSelectAssignment: (assignment: ShiftAssignmentView) => void;
}

export function ShiftsAgendaView({
  assignments,
  onSelectDay,
  onSelectAssignment,
}: ShiftsAgendaViewProps) {
  if (assignments.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-[22px] border border-dashed border-[var(--border-dashed)] bg-[var(--bg-surface-muted)] px-6 py-14 text-center">
        <CalendarDays
          className="h-9 w-9 text-[var(--text-tertiary)]"
          strokeWidth={1.6}
          aria-hidden="true"
        />
        <p className="text-sm font-semibold text-[var(--text-primary)]">
          Sin turnos programados en este período
        </p>
        <p className="max-w-md text-xs text-[var(--text-secondary)]">
          Usa &ldquo;Generar rotación&rdquo; o crea una asignación manual para planificar el calendario.
        </p>
      </div>
    );
  }

  const grouped = new Map<string, ShiftAssignmentView[]>();
  const sorted = [...assignments].sort((a, b) => {
    const d = a.shiftDate.localeCompare(b.shiftDate);
    if (d !== 0) return d;
    return (a.template.sortOrder ?? 99) - (b.template.sortOrder ?? 99);
  });

  for (const item of sorted) {
    const list = grouped.get(item.shiftDate);
    if (list) list.push(item);
    else grouped.set(item.shiftDate, [item]);
  }

  return (
    <div className="flex flex-col gap-3">
      {Array.from(grouped.entries()).map(([isoDate, dayItems]) => (
        <section
          key={isoDate}
          className="rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              {formatLongDateEs(isoDate)}
            </h3>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="no-print"
              onClick={() => onSelectDay(isoDate)}
              leftIcon={<Plus className="h-3.5 w-3.5" />}
            >
              Añadir turno
            </Button>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {dayItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectAssignment(item)}
                className="flex flex-col gap-1.5 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3 text-left transition-all hover:border-[var(--border-strong)] hover:bg-[var(--bg-card)] cursor-pointer"
                style={{
                  borderLeftWidth: '4px',
                  borderLeftColor: item.color,
                }}
              >
                <span className="text-[13.5px] font-bold text-[var(--text-primary)]">
                  {item.displayLabel}
                </span>
                <div className="tabular-nums flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {item.startTime} – {item.endTime}
                  </span>
                  {item.crossesMidnight && item.endDate !== item.shiftDate && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-card)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                      <Moon className="h-3 w-3" aria-hidden="true" />
                      Hasta {formatDateBo(item.endDate)}
                    </span>
                  )}
                </div>
                {item.notes && (
                  <p className="text-xs text-[var(--text-tertiary)]">
                    {item.notes}
                  </p>
                )}
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
