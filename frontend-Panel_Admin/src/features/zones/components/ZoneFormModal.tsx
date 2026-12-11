import { useEffect, useState, type FormEvent } from 'react';
import { Check, PenTool } from 'lucide-react';
import { cn } from '../../../lib/cn';
import type { BranchView } from '../../../types/branch.types';
import { Button, DropdownSelect, Input, Modal } from '../../../ui';
import {
  DEFAULT_ZONE_COLOR,
  ZONE_COLOR_PRESETS,
} from '../lib/zone-constants';
import type { ZoneView } from '../types/zone.types';

export interface ZoneFormValues {
  name: string;
  color: string;
  isActive: boolean;
  branchId: string;
}

interface ZoneFormModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  zone: ZoneView | null;
  initialColor?: string;
  pointsCount: number;
  isGlobalAdmin: boolean;
  branches: BranchView[];
  defaultBranchId: string | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (values: ZoneFormValues) => void;
  onStartEditGeometry?: (zone: ZoneView) => void;
}

export function ZoneFormModal({
  open,
  mode,
  zone,
  initialColor = DEFAULT_ZONE_COLOR,
  pointsCount,
  isGlobalAdmin,
  branches,
  defaultBranchId,
  isSubmitting,
  onClose,
  onSubmit,
  onStartEditGeometry,
}: ZoneFormModalProps) {
  const [name, setName] = useState('');
  const [color, setColor] = useState(initialColor);
  const [isActive, setIsActive] = useState(true);
  const [branchId, setBranchId] = useState(defaultBranchId ?? '');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setLocalError(null);
    if (mode === 'edit' && zone) {
      setName(zone.name);
      setColor(zone.color || DEFAULT_ZONE_COLOR);
      setIsActive(zone.isActive);
      setBranchId(zone.branchId);
    } else {
      setName('');
      setColor(initialColor);
      setIsActive(true);
      setBranchId(defaultBranchId ?? branches[0]?.id ?? '');
    }
  }, [open, mode, zone, initialColor, defaultBranchId, branches]);

  const showBranchPicker = mode === 'create' && isGlobalAdmin && !defaultBranchId;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setLocalError('Ingresa un nombre para la zona.');
      return;
    }
    if (trimmedName.length < 2) {
      setLocalError('El nombre debe tener al menos 2 caracteres.');
      return;
    }
    if (mode === 'create' && !branchId) {
      setLocalError('Selecciona una sucursal para registrar la zona.');
      return;
    }
    setLocalError(null);
    onSubmit({
      name: trimmedName,
      color,
      isActive,
      branchId,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'create' ? 'Guardar nueva zona' : 'Editar zona'}
      description={
        mode === 'create'
          ? `Polígono definido con ${pointsCount} vértices. Asigna un nombre y color para identificarla en el mapa.`
          : 'Actualiza el nombre, color o estado de la zona, o ajusta sus vértices directamente en el mapa.'
      }
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {localError && (
          <div
            role="alert"
            className="rounded-2xl border border-[var(--status-error-border)] bg-[var(--status-error-bg)] px-4 py-3 text-xs font-medium text-[var(--status-error-text)]"
          >
            {localError}
          </div>
        )}

        <Input
          label="Nombre de la zona"
          placeholder="Ej. Los Chapacos"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          autoFocus
          required
        />

        {showBranchPicker && (
          <DropdownSelect
            label="Sucursal"
            value={branchId}
            onChange={setBranchId}
            placeholder="Selecciona una sucursal"
            options={branches.map((branch) => ({
              value: branch.id,
              label: `${branch.name} (${branch.departmentCode})`,
            }))}
          />
        )}

        {/* Selector de color de polígono */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
              Color en el mapa
            </span>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)]">
              <span
                className="h-3.5 w-3.5 rounded-full border border-black/15"
                style={{ backgroundColor: color }}
              />
              <span className="tabular-nums uppercase">{color}</span>
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value.toUpperCase())}
                aria-label="Elegir color personalizado"
                className="sr-only"
              />
            </label>
          </div>

          <div
            className="flex flex-wrap items-center gap-2"
            role="radiogroup"
            aria-label="Colores sugeridos para la zona"
          >
            {ZONE_COLOR_PRESETS.map((preset) => {
              const selected =
                color.toLowerCase() === preset.hex.toLowerCase();
              return (
                <button
                  key={preset.hex}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={preset.label}
                  title={preset.label}
                  onClick={() => setColor(preset.hex)}
                  style={{ backgroundColor: preset.hex }}
                  className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-full transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-card)]',
                    selected &&
                      'scale-110 ring-2 ring-[var(--text-primary)] ring-offset-2 ring-offset-[var(--bg-card)]',
                  )}
                >
                  {selected && (
                    <Check className="h-4 w-4 text-white drop-shadow" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Estado Activa / Inactiva */}
        <div className="space-y-1.5">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
            Estado de cobertura
          </span>
          <div className="grid grid-cols-2 gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card-subtle)] p-1">
            <button
              type="button"
              onClick={() => setIsActive(true)}
              className={cn(
                'h-9 rounded-xl text-xs font-semibold transition',
                isActive
                  ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-ink)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
              )}
            >
              Activa
            </button>
            <button
              type="button"
              onClick={() => setIsActive(false)}
              className={cn(
                'h-9 rounded-xl text-xs font-semibold transition',
                !isActive
                  ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-ink)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
              )}
            >
              Inactiva
            </button>
          </div>
        </div>

        {/* Acción rápida para editar vértices en el mapa */}
        {mode === 'edit' && zone && onStartEditGeometry && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card-subtle)] px-4 py-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                Contorno del polígono
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                {zone.coordinates.length} vértices registrados
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              leftIcon={<PenTool className="h-3.5 w-3.5" />}
              onClick={() => onStartEditGeometry(zone)}
            >
              Editar en mapa
            </Button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancelar
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {mode === 'create' ? 'Crear zona' : 'Guardar cambios'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
