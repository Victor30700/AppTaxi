import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';
import { ApiError } from '../../../lib/api-client';
import type { MobileGroupView } from '../../../types/mobile-unit.types';
import { Button, DatePicker, DropdownSelect, Input, Modal } from '../../../ui';
import { shiftsApi } from '../api/shifts.api';

interface ShiftGenerateModalProps {
  open: boolean;
  onClose: () => void;
  branchId?: string | null;
  defaultFromDate: string;
  defaultToDate: string;
  groups: MobileGroupView[];
  onGenerated: () => void;
}

export function ShiftGenerateModal({
  open,
  onClose,
  branchId,
  defaultFromDate,
  defaultToDate,
  groups,
  onGenerated,
}: ShiftGenerateModalProps) {
  const activeGroups = useMemo(
    () => groups.filter((g) => g.isActive),
    [groups],
  );

  const [fromDate, setFromDate] = useState(defaultFromDate);
  const [toDate, setToDate] = useState(defaultToDate);
  const [overwrite, setOverwrite] = useState(false);

  // Configuración Día / Tarde (grupos)
  const [includeDayGroups, setIncludeDayGroups] = useState(true);
  const [orderedGroupIds, setOrderedGroupIds] = useState<string[]>([]);
  const [startingGroupIndex, setStartingGroupIndex] = useState(0);
  const [alternateDayAfternoonOnCycle, setAlternateDayAfternoonOnCycle] =
    useState(true);

  // Configuración Noche (rango numérico)
  const [includeNightRange, setIncludeNightRange] = useState(true);
  const [minMobileNumber, setMinMobileNumber] = useState('0');
  const [maxMobileNumber, setMaxMobileNumber] = useState('210');
  const [blockSize, setBlockSize] = useState('10');
  const [startNumber, setStartNumber] = useState('0');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setFromDate(defaultFromDate);
    setToDate(defaultToDate);
    setOverwrite(false);
    setIncludeDayGroups(true);
    setOrderedGroupIds(activeGroups.map((g) => g.id));
    setStartingGroupIndex(0);
    setAlternateDayAfternoonOnCycle(true);
    setIncludeNightRange(true);
    setMinMobileNumber('0');
    setMaxMobileNumber('210');
    setBlockSize('10');
    setStartNumber('0');
  }, [open, defaultFromDate, defaultToDate, activeGroups]);

  const groupMap = useMemo(
    () => new Map(activeGroups.map((g) => [g.id, g])),
    [activeGroups],
  );

  const orderedGroups = useMemo(
    () =>
      orderedGroupIds
        .map((id) => groupMap.get(id))
        .filter((g): g is MobileGroupView => Boolean(g)),
    [orderedGroupIds, groupMap],
  );

  const moveGroup = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= orderedGroupIds.length) return;
    const next = [...orderedGroupIds];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    setOrderedGroupIds(next);
  };

  const startingGroupOptions = orderedGroups.map((g, idx) => ({
    value: String(idx),
    label: `${idx + 1}. ${g.name}`,
  }));

  const handleSubmit = async () => {
    setError(null);
    if (!fromDate || !toDate) {
      setError('Selecciona las fechas de inicio y fin.');
      return;
    }
    if (fromDate > toDate) {
      setError('La fecha inicial no puede ser posterior a la fecha final.');
      return;
    }
    if (!includeDayGroups && !includeNightRange) {
      setError('Activa al menos una configuración (Día/Tarde o Noche).');
      return;
    }

    const minNum = Number(minMobileNumber);
    const maxNum = Number(maxMobileNumber);
    const bSize = Number(blockSize);
    const startNum = startNumber.trim() === '' ? minNum : Number(startNumber);

    if (includeNightRange) {
      if (
        !Number.isInteger(minNum) ||
        minNum < 0 ||
        !Number.isInteger(maxNum) ||
        maxNum < minNum
      ) {
        setError('Revisa el rango mínimo y máximo del bloque nocturno.');
        return;
      }
      if (!Number.isInteger(bSize) || bSize < 1) {
        setError('El tamaño de bloque nocturno debe ser al menos 1.');
        return;
      }
      if (!Number.isInteger(startNum) || startNum < minNum || startNum > maxNum) {
        setError('El número inicial nocturno debe estar dentro del rango mínimo y máximo.');
        return;
      }
    }

    setSaving(true);
    try {
      const res = await shiftsApi.generateSchedule({
        branchId: branchId ?? undefined,
        fromDate,
        toDate,
        overwrite,
        dayGroups: includeDayGroups
          ? {
              groupIds: orderedGroupIds.length > 0 ? orderedGroupIds : undefined,
              startingGroupIndex,
              alternateDayAfternoonOnCycle,
            }
          : undefined,
        nightRange: includeNightRange
          ? {
              minMobileNumber: minNum,
              maxMobileNumber: maxNum,
              blockSize: bSize,
              startNumber: startNum,
            }
          : undefined,
      });

      toast.success(
        `Rotación generada: ${res.created} creada(s), ${res.updated} actualizada(s), ${res.skipped} omitida(s).`,
      );
      onGenerated();
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo generar la rotación de turnos.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Generar rotación automática"
      description="Programa automáticamente los turnos de Día/Tarde por grupos y el bloque nocturno por rango de móviles."
      size="lg"
    >
      <div className="flex flex-col gap-5">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-[14px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3.5 py-3 text-xs text-[var(--status-danger-text)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Rango de fechas y política de sobrescritura */}
        <div className="grid gap-3.5 sm:grid-cols-2">
          <DatePicker
            label="Desde"
            placeholder="Fecha inicial"
            value={fromDate}
            maxDate={toDate || undefined}
            onChange={setFromDate}
          />
          <DatePicker
            label="Hasta"
            placeholder="Fecha final"
            value={toDate}
            minDate={fromDate || undefined}
            onChange={setToDate}
          />
        </div>

        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-3">
          <div>
            <p className="text-[13px] font-semibold text-[var(--text-primary)]">
              Sobrescribir asignaciones existentes
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Si está desactivado, se respetarán los días ya asignados y solo se completarán los vacíos.
            </p>
          </div>
          <input
            type="checkbox"
            checked={overwrite}
            onChange={(e) => setOverwrite(e.target.checked)}
            className="h-4 w-4 shrink-0 accent-[var(--action-primary-bg)] cursor-pointer"
          />
        </label>

        {/* Configuración Día / Tarde */}
        <div className="flex flex-col gap-3.5 rounded-[18px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-4">
          <label className="flex cursor-pointer items-center justify-between gap-2">
            <div>
              <p className="text-[13.5px] font-bold text-[var(--text-primary)]">
                Turnos de Día / Tarde (por grupos)
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Define el orden de rotación y con qué grupo iniciar el período.
              </p>
            </div>
            <input
              type="checkbox"
              checked={includeDayGroups}
              onChange={(e) => setIncludeDayGroups(e.target.checked)}
              className="h-4 w-4 shrink-0 accent-[var(--action-primary-bg)] cursor-pointer"
            />
          </label>

          {includeDayGroups && (
            <div className="flex flex-col gap-3 border-t border-[var(--border-subtle)] pt-3">
              {orderedGroups.length > 0 ? (
                <>
                  <DropdownSelect
                    label="Grupo inicial"
                    options={startingGroupOptions}
                    value={String(startingGroupIndex)}
                    onChange={(v) => setStartingGroupIndex(Number(v) || 0)}
                  />

                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-[var(--text-secondary)]">
                      Orden de grupos en la rotación
                    </span>
                    <div className="flex max-h-36 flex-col gap-1.5 overflow-y-auto rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2">
                      {orderedGroups.map((group, idx) => (
                        <div
                          key={group.id}
                          className="flex items-center justify-between gap-2 rounded-[10px] bg-[var(--bg-surface-muted)] px-3 py-1.5 text-xs"
                        >
                          <span className="font-semibold text-[var(--text-primary)]">
                            <span className="tabular-nums mr-2 text-[var(--text-tertiary)]">
                              {idx + 1}.
                            </span>
                            {group.name}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveGroup(idx, -1)}
                              aria-label={`Subir ${group.name}`}
                              className="flex h-6 w-6 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowUp className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === orderedGroups.length - 1}
                              onClick={() => moveGroup(idx, 1)}
                              aria-label={`Bajar ${group.name}`}
                              className="flex h-6 w-6 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowDown className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-xs text-[var(--text-secondary)]">
                  No hay grupos activos registrados todavía.
                </p>
              )}

              <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-[var(--text-primary)]">
                <input
                  type="checkbox"
                  checked={alternateDayAfternoonOnCycle}
                  onChange={(e) =>
                    setAlternateDayAfternoonOnCycle(e.target.checked)
                  }
                  className="h-4 w-4 shrink-0 accent-[var(--action-primary-bg)] cursor-pointer"
                />
                <span>
                  Alternar orden Mañana/Tarde en cada vuelta completa para repartir equitativamente
                </span>
              </label>
            </div>
          )}
        </div>

        {/* Configuración Noche */}
        <div className="flex flex-col gap-3.5 rounded-[18px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-4">
          <label className="flex cursor-pointer items-center justify-between gap-2">
            <div>
              <p className="text-[13.5px] font-bold text-[var(--text-primary)]">
                Turno Nocturno (por bloques de móviles)
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Avanza secuencialmente por bloques numéricos cada noche.
              </p>
            </div>
            <input
              type="checkbox"
              checked={includeNightRange}
              onChange={(e) => setIncludeNightRange(e.target.checked)}
              className="h-4 w-4 shrink-0 accent-[var(--action-primary-bg)] cursor-pointer"
            />
          </label>

          {includeNightRange && (
            <div className="grid gap-3 border-t border-[var(--border-subtle)] pt-3 sm:grid-cols-2 lg:grid-cols-4">
              <Input
                label="Móvil mínimo"
                type="number"
                min={0}
                value={minMobileNumber}
                onChange={(e) => setMinMobileNumber(e.target.value)}
                className="tabular-nums"
              />
              <Input
                label="Móvil máximo"
                type="number"
                min={0}
                value={maxMobileNumber}
                onChange={(e) => setMaxMobileNumber(e.target.value)}
                className="tabular-nums"
              />
              <Input
                label="Tamaño bloque"
                type="number"
                min={1}
                value={blockSize}
                onChange={(e) => setBlockSize(e.target.value)}
                className="tabular-nums"
              />
              <Input
                label="Iniciar en móvil"
                type="number"
                min={0}
                value={startNumber}
                onChange={(e) => setStartNumber(e.target.value)}
                className="tabular-nums"
              />
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[var(--border-subtle)] pt-4">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button
            variant="primary"
            isLoading={saving}
            onClick={() => void handleSubmit()}
            leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={1.9} />}
          >
            Generar rotación
          </Button>
        </div>
      </div>
    </Modal>
  );
}
