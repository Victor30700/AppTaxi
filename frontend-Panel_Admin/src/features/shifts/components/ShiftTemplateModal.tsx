import { useEffect, useState } from 'react';
import { AlertCircle, Save } from 'lucide-react';
import { toast } from 'sonner';
import { ApiError } from '../../../lib/api-client';
import { cn } from '../../../lib/cn';
import { Button, DropdownSelect, Input, Modal } from '../../../ui';
import { shiftsApi } from '../api/shifts.api';
import type {
  ShiftAssignmentMode,
  ShiftTemplateView,
} from '../types/shift.types';

interface ShiftTemplateModalProps {
  open: boolean;
  onClose: () => void;
  branchId?: string | null;
  template: ShiftTemplateView | null;
  nextSortOrder: number;
  onSaved: () => void;
}

const ASSIGNMENT_MODE_OPTIONS = [
  { value: 'GROUP', label: 'Por grupo de móviles (ej. Grupo A)' },
  { value: 'MOBILE_RANGE', label: 'Por rango numérico (ej. 129–138)' },
];

const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;
const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

export function ShiftTemplateModal({
  open,
  onClose,
  branchId,
  template,
  nextSortOrder,
  onSaved,
}: ShiftTemplateModalProps) {
  const isEdit = Boolean(template);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [startTime, setStartTime] = useState('06:00');
  const [endTime, setEndTime] = useState('12:00');
  const [crossesMidnight, setCrossesMidnight] = useState(false);
  const [assignmentMode, setAssignmentMode] =
    useState<ShiftAssignmentMode>('GROUP');
  const [color, setColor] = useState('#3B82F6');
  const [sortOrder, setSortOrder] = useState(1);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (template) {
      setCode(template.code);
      setName(template.name);
      setStartTime(template.startTime);
      setEndTime(template.endTime);
      setCrossesMidnight(template.crossesMidnight);
      setAssignmentMode(template.assignmentMode);
      setColor(template.color);
      setSortOrder(template.sortOrder);
      setIsActive(template.isActive);
    } else {
      setCode('');
      setName('');
      setStartTime('18:00');
      setEndTime('21:00');
      setCrossesMidnight(false);
      setAssignmentMode('GROUP');
      setColor('#688AF1');
      setSortOrder(nextSortOrder);
      setIsActive(true);
    }
  }, [open, template, nextSortOrder]);

  const handleSubmit = async () => {
    setError(null);
    if (!isEdit && !code.trim()) {
      setError('Ingresa un código corto para la plantilla (ej. REFUERZO).');
      return;
    }
    if (!name.trim()) {
      setError('Ingresa el nombre del turno.');
      return;
    }
    if (!TIME_REGEX.test(startTime.trim()) || !TIME_REGEX.test(endTime.trim())) {
      setError('Las horas deben tener formato 24h HH:mm (ej. 06:00, 21:00).');
      return;
    }
    if (!HEX_COLOR_REGEX.test(color.trim())) {
      setError('Selecciona un color válido en formato hexadecimal (#RRGGBB).');
      return;
    }

    setSaving(true);
    try {
      if (isEdit && template) {
        await shiftsApi.updateTemplate(template.id, {
          name: name.trim(),
          startTime: startTime.trim(),
          endTime: endTime.trim(),
          crossesMidnight,
          assignmentMode,
          color: color.trim().toUpperCase(),
          sortOrder: Number(sortOrder) || 1,
          isActive,
        });
        toast.success(`Plantilla "${name.trim()}" actualizada.`);
      } else {
        await shiftsApi.createTemplate({
          branchId: branchId ?? undefined,
          code: code.trim().toUpperCase(),
          name: name.trim(),
          startTime: startTime.trim(),
          endTime: endTime.trim(),
          crossesMidnight,
          assignmentMode,
          color: color.trim().toUpperCase(),
          sortOrder: Number(sortOrder) || nextSortOrder,
        });
        toast.success(`Plantilla "${name.trim()}" creada.`);
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo guardar la plantilla de turno.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Editar plantilla: ${template?.name}` : 'Nueva plantilla de turno'}
      description="Configura el horario, modo de asignación y color identificador en el calendario."
      size="md"
    >
      <div className="flex flex-col gap-4">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-[14px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3.5 py-3 text-xs text-[var(--status-danger-text)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid gap-3.5 sm:grid-cols-2">
          {!isEdit && (
            <Input
              label="Código"
              placeholder="Ej. EXTRA"
              maxLength={30}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="uppercase"
            />
          )}
          <div className={cn(!isEdit ? '' : 'sm:col-span-2')}>
            <Input
              label="Nombre del turno"
              placeholder="Ej. Mañana, Tarde, Noche"
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <Input
            label="Hora inicio (24h)"
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="tabular-nums"
          />
          <Input
            label="Hora fin (24h)"
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="tabular-nums"
          />
        </div>

        <DropdownSelect
          label="Modo de asignación"
          options={ASSIGNMENT_MODE_OPTIONS}
          value={assignmentMode}
          onChange={(val) => setAssignmentMode(val as ShiftAssignmentMode)}
        />

        <div className="grid gap-3.5 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-[var(--text-primary)]">
              Color del turno
            </span>
            <div className="flex items-center gap-2.5">
              <input
                type="color"
                value={HEX_COLOR_REGEX.test(color) ? color : '#3B82F6'}
                onChange={(e) => setColor(e.target.value.toUpperCase())}
                aria-label="Seleccionar color del turno"
                className="h-11 w-14 shrink-0 cursor-pointer rounded-[12px] border border-[var(--border-input)] bg-[var(--bg-input)] p-1"
              />
              <Input
                value={color}
                onChange={(e) => setColor(e.target.value.toUpperCase())}
                placeholder="#3B82F6"
                maxLength={7}
                className="tabular-nums uppercase"
              />
            </div>
          </div>

          <Input
            label="Orden de visualización"
            type="number"
            min={1}
            value={String(sortOrder)}
            onChange={(e) => setSortOrder(Math.max(1, Number(e.target.value) || 1))}
            className="tabular-nums"
          />
        </div>

        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-3">
          <div>
            <p className="text-[13px] font-semibold text-[var(--text-primary)]">
              Termina al día siguiente (turno nocturno)
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Activa esta opción si el horario cruza la medianoche (ej. 21:00 a 06:00).
            </p>
          </div>
          <input
            type="checkbox"
            checked={crossesMidnight}
            onChange={(e) => setCrossesMidnight(e.target.checked)}
            className="h-4 w-4 shrink-0 accent-[var(--action-primary-bg)] cursor-pointer"
          />
        </label>

        {isEdit && (
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-3">
            <div>
              <p className="text-[13px] font-semibold text-[var(--text-primary)]">
                Plantilla activa
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Las plantillas inactivas no se incluyen al generar rotaciones automáticas.
              </p>
            </div>
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 shrink-0 accent-[var(--action-primary-bg)] cursor-pointer"
            />
          </label>
        )}

        <div className="flex items-center justify-end gap-2.5 border-t border-[var(--border-subtle)] pt-4">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button
            variant="primary"
            isLoading={saving}
            onClick={() => void handleSubmit()}
            leftIcon={<Save className="h-4 w-4" strokeWidth={1.9} />}
          >
            {isEdit ? 'Guardar cambios' : 'Crear plantilla'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
