import type { ShiftAssignmentView, ShiftCalendarViewMode } from '../types/shift.types';

export const WEEKDAY_SHORT_LABELS = [
  'Lun',
  'Mar',
  'Mié',
  'Jue',
  'Vie',
  'Sáb',
  'Dom',
] as const;

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + days);
  return next;
}

export function getStartOfWeekMonday(date: Date): Date {
  const day = date.getDay(); // 0=Dom, 1=Lun...
  const diff = day === 0 ? -6 : 1 - day;
  return addDays(date, diff);
}

export function getMonthGridDays(anchorDate: Date): Date[] {
  const firstOfMonth = new Date(
    anchorDate.getFullYear(),
    anchorDate.getMonth(),
    1,
  );
  const lastOfMonth = new Date(
    anchorDate.getFullYear(),
    anchorDate.getMonth() + 1,
    0,
  );
  const gridStart = getStartOfWeekMonday(firstOfMonth);
  const lastDay = lastOfMonth.getDay();
  const trailingDays = lastDay === 0 ? 0 : 7 - lastDay;
  const gridEnd = addDays(lastOfMonth, trailingDays);

  const days: Date[] = [];
  let cursor = gridStart;
  while (cursor <= gridEnd) {
    days.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return days;
}

export function getWeekDays(anchorDate: Date): Date[] {
  const start = getStartOfWeekMonday(anchorDate);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/**
 * Calcula el rango [fromDate, toDate] a solicitar al backend según la vista activa.
 * En vista Mes incluye el día anterior al inicio de la grilla para capturar
 * turnos nocturnos que cruzan medianoche hacia el primer día visible.
 */
export function getCalendarFetchRange(
  anchorDate: Date,
  viewMode: ShiftCalendarViewMode,
): { fromDate: string; toDate: string; visibleStart: string; visibleEnd: string } {
  if (viewMode === 'week') {
    const days = getWeekDays(anchorDate);
    const visibleStart = toIsoDate(days[0]);
    const visibleEnd = toIsoDate(days[6]);
    return {
      fromDate: toIsoDate(addDays(days[0], -1)),
      toDate: visibleEnd,
      visibleStart,
      visibleEnd,
    };
  }

  if (viewMode === 'agenda') {
    const first = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), 1);
    const last = new Date(anchorDate.getFullYear(), anchorDate.getMonth() + 1, 0);
    const visibleStart = toIsoDate(first);
    const visibleEnd = toIsoDate(last);
    return {
      fromDate: visibleStart,
      toDate: visibleEnd,
      visibleStart,
      visibleEnd,
    };
  }

  const gridDays = getMonthGridDays(anchorDate);
  const visibleStart = toIsoDate(gridDays[0]);
  const visibleEnd = toIsoDate(gridDays[gridDays.length - 1]);
  return {
    fromDate: toIsoDate(addDays(gridDays[0], -1)),
    toDate: visibleEnd,
    visibleStart,
    visibleEnd,
  };
}

export function formatMonthTitle(anchorDate: Date): string {
  const formatted = new Intl.DateTimeFormat('es-BO', {
    month: 'long',
    year: 'numeric',
  }).format(anchorDate);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function formatWeekRangeTitle(anchorDate: Date): string {
  const days = getWeekDays(anchorDate);
  const fmt = new Intl.DateTimeFormat('es-BO', {
    day: 'numeric',
    month: 'short',
  });
  return `${fmt.format(days[0])} – ${fmt.format(days[6])} ${days[6].getFullYear()}`;
}

export function formatLongDateEs(isoDate: string): string {
  const date = parseIsoDate(isoDate);
  const formatted = new Intl.DateTimeFormat('es-BO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export interface CalendarDaySlotEntry {
  assignment: ShiftAssignmentView;
  /** true cuando el evento inició el día anterior y cruza medianoche hacia este día */
  isContinuation: boolean;
}

/**
 * Agrupa asignaciones por fecha YYYY-MM-DD incluyendo la continuación del día siguiente
 * para turnos nocturnos multi-día (crossesMidnight && endDate !== shiftDate).
 */
export function buildAssignmentsByDayMap(
  assignments: ShiftAssignmentView[],
): Map<string, CalendarDaySlotEntry[]> {
  const map = new Map<string, CalendarDaySlotEntry[]>();

  const pushEntry = (iso: string, entry: CalendarDaySlotEntry) => {
    const existing = map.get(iso);
    if (existing) {
      existing.push(entry);
    } else {
      map.set(iso, [entry]);
    }
  };

  for (const assignment of assignments) {
    pushEntry(assignment.shiftDate, { assignment, isContinuation: false });
    if (
      assignment.crossesMidnight &&
      assignment.endDate &&
      assignment.endDate !== assignment.shiftDate
    ) {
      pushEntry(assignment.endDate, { assignment, isContinuation: true });
    }
  }

  for (const entries of map.values()) {
    entries.sort((a, b) => {
      if (a.isContinuation !== b.isContinuation) {
        return a.isContinuation ? -1 : 1;
      }
      const orderDiff =
        (a.assignment.template.sortOrder ?? 99) -
        (b.assignment.template.sortOrder ?? 99);
      if (orderDiff !== 0) return orderDiff;
      return a.assignment.startTime.localeCompare(b.assignment.startTime);
    });
  }

  return map;
}
