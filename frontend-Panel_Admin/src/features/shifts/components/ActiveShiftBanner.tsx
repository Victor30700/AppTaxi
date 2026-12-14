import { Clock, Moon, Radio, RefreshCw } from 'lucide-react';
import { formatDateBo } from '../../../lib/formatters';
import { Button } from '../../../ui';
import type { CurrentActiveShiftsResponse } from '../types/shift.types';

interface ActiveShiftBannerProps {
  currentShifts?: CurrentActiveShiftsResponse;
  isLoading: boolean;
  onRefresh: () => void;
}

/**
 * Bloque Bento obsidiana que muestra el turno activo en tiempo real.
 */
export function ActiveShiftBanner({
  currentShifts,
  isLoading,
  onRefresh,
}: ActiveShiftBannerProps) {
  const activeList = currentShifts?.activeShifts ?? [];

  return (
    <section
      aria-label="Turno activo actual"
      className="flex flex-col justify-between gap-4 rounded-[24px] bg-[var(--bg-obsidian)] p-5 text-white shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-[var(--accent-lime)]">
            <Radio className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Turno activo ahora
            </p>
            <p className="tabular-nums text-xs text-zinc-300">
              {currentShifts
                ? `${formatDateBo(currentShifts.localDate)} · ${currentShifts.localTime}`
                : 'Consultando horario vigente...'}
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={isLoading}
          onClick={onRefresh}
          className="no-print border border-white/15 bg-white/[0.06] text-zinc-200 hover:bg-white/[0.14] hover:text-white"
          leftIcon={
            <RefreshCw
              className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
              strokeWidth={1.9}
            />
          }
        >
          Actualizar
        </Button>
      </div>

      {isLoading ? (
        <div className="rounded-[16px] border border-white/10 bg-white/[0.04] px-4 py-3 text-xs text-zinc-300">
          Verificando turnos en curso...
        </div>
      ) : activeList.length === 0 ? (
        <div className="rounded-[16px] border border-white/10 bg-white/[0.04] px-4 py-3.5">
          <p className="text-sm font-semibold text-white">
            Sin turno programado en este horario
          </p>
          <p className="mt-0.5 text-xs text-zinc-400">
            No existe una asignación activa para la hora actual en esta sucursal.
          </p>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2.5">
          {activeList.map((shift) => (
            <div
              key={shift.id}
              className="flex flex-1 min-w-[220px] items-center gap-3 rounded-[16px] border border-white/12 bg-white/[0.06] px-4 py-3"
            >
              <span
                className="h-3.5 w-3.5 shrink-0 rounded-full ring-2 ring-white/25"
                style={{ backgroundColor: shift.color }}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-white">
                  {shift.displayLabel}
                </p>
                <p className="tabular-nums mt-0.5 inline-flex items-center gap-1.5 text-xs text-zinc-300">
                  <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>
                    {shift.startTime} – {shift.endTime}
                  </span>
                  {shift.crossesMidnight && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10.5px] font-medium text-zinc-200">
                      <Moon className="h-2.5 w-2.5" aria-hidden="true" />
                      Nocturno
                    </span>
                  )}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
