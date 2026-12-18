import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { ApiError } from '../../../lib/api-client';
import type { MobileGroupView } from '../../../types/mobile-unit.types';
import { Button, DatePicker, DropdownSelect, Input, Modal } from '../../../ui';
import { shiftsApi } from '../api/shifts.api';
import type {
  ShiftAssignmentView,
  ShiftTemplateView,
} from '../types/shift.types';

interface ShiftAssignmentModalProps {
  open: boolean;
  onClose: () => void;
  assignment: ShiftAssignmentView | null;
  defaultDate: string;
  templates: ShiftTemplateView[];
  groups: MobileGroupView[];
  onSaved: () => void;
}

export function ShiftAssignmentModal({
  open,
  onClose,
  assignment,
  defaultDate,
  templates,
  groups,
  onSaved,
}: ShiftAssignmentModalProps) {
  const isEdit = Boolean(assignment);

  const activeTemplates = useMemo(
    () =>
      templates
        .filter((t) => t.isActive || t.id === assignment?.template.id)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [templates, assignment],
  );

  const activeGroups = useMemo(
    () =>
      groups.filter(
        (g) => g.isActive || g.id === assignment?.mobileGroup?.id,
      ),
    [groups, assignment],
  );

  const [shiftTemplateId, setShiftTemplateId] = useState('');
  const [shiftDate, setShiftDate] = useState(defaultDate);
  const [mobileGroupId, setMobileGroupId] = useState('');
  const [rangeStart, setRangeStart] = useState('');
  const [rangeEnd, setRangeEnd] = useState('');
  const [notes, setNotes] = useState('');
  const [overwrite, setOverwrite] = useState(false);

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasConflict, setHasConflict] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setHasConflict(false);
    setOverwrite(false);

    if (assignment) {
      setShiftTemplateId(assignment.template.id);
      setShiftDate(assignment.shiftDate);
      setMobileGroupId(assignment.mobileGroup?.id ?? '');
      setRangeStart(
        assignment.rangeStart !== null ? String(assignment.rangeStart) : '',
      );
      setRangeEnd(
        assignment.rangeEnd !== null ? String(assignment.rangeEnd) : '',
      );
      setNotes(assignment.notes ?? '');
    } else {
      setShiftTemplateId(activeTemplates[0]?.id ?? '');
      setShiftDate(defaultDate);
      setMobileGroupId(activeGroups[0]?.id ?? '');
      setRangeStart('0');
      setRangeEnd('9');
      setNotes('');
    }
  }, [open, assignment, defaultDate, activeTemplates, activeGroups]);

  const selectedTemplate = useMemo(
    () => activeTemplates.find((t) => t.id === shiftTemplateId) ?? null,
    [activeTemplates, shiftTemplateId],
  );

  const assignmentMode =
    assignment?.template.assignmentMode ??
    selectedTemplate?.assignmentMode ??
    'GROUP';

  const templateOptions = activeTemplates.map((t) => ({
    value: t.id,
    label: `${t.name} (${t.startTime} – ${t.endTime})`,
  }));

  const groupOptions = activeGroups.map((g) => ({
    value: g.id,
    label: g.name,
  }));

  const handleSubmit = async (forceOverwrite?: boolean) => {
    setError(null);
    setHasConflict(false);

    if (!shiftTemplateId) {
      setError('Selecciona una plantilla de turno.');
      return;
    }
    if (!shiftDate) {
      setError('Selecciona la fecha del turno.');
      return;
    }

    if (assignmentMode === 'GROUP' && !mobileGroupId) {
      setError('Selecciona un grupo de móviles.');
      return;
    }

    const startNum = Number(rangeStart);
    const endNum = Number(rangeEnd);
    if (assignmentMode === 'MOBILE_RANGE') {
      if (
        rangeStart.trim() === '' ||
        rangeEnd.trim() === '' ||
        !Number.isInteger(startNum) ||
        !Number.isInteger(endNum) ||
        startNum < 0 ||
        endNum < startNum
      ) {
        setError('Ingresa un rango numérico válido (inicio y fin, fin ≥ inicio).');
        return;
      }
    }

    setSaving(true);
    try {
      if (isEdit && assignment) {
        await shiftsApi.updateAssignment(assignment.id, {
          shiftDate,
          mobileGroupId: assignmentMode === 'GROUP' ? mobileGroupId : null,
          rangeStart: assignmentMode === 'MOBILE_RANGE' ? startNum : null,
          rangeEnd: assignmentMode === 'MOBILE_RANGE' ? endNum : null,
          notes: notes.trim() || null,
        });
        toast.success('Asignación de turno actualizada.');
      } else {
        await shiftsApi.createAssignment({
          shiftTemplateId,
          shiftDate,
          mobileGroupId: assignmentMode === 'GROUP' ? mobileGroupId : undefined,
          rangeStart:
            assignmentMode === 'MOBILE_RANGE' ? startNum : undefined,
          rangeEnd: assignmentMode === 'MOBILE_RANGE' ? endNum : undefined,
          notes: notes.trim() || null,
          overwrite: forceOverwrite ?? overwrite,
        });
        toast.success('Asignación de turno guardada.');
      }
      onSaved();
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.statusCode === 409 && !isEdit) {
          setHasConflict(true);
        }
      } else {
        setError('No se pudo guardar la asignación.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!assignment) return;
    setError(null);
    setDeleting(true);
    try {
      await shiftsApi.deleteAssignment(assignment.id);
      toast.success('Asignación eliminada del calendario.');
      onSaved();
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo eliminar la asignación.',
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Editar asignación de turno' : 'Nueva asignación manual'}
      description={
        isEdit
          ? `${assignment?.displayLabel ?? ''}`
          : 'Asigna un grupo o rango de móviles a un día y turno específico.'
      }
      size="md"
    >
      <div className="flex flex-col gap-4">
        {error && (
          <div
            role="alert"
            className="flex flex-col gap-2 rounded-[14px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3.5 py-3 text-xs text-[var(--status-danger-text)]"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            {hasConflict && (
              <div className="pt-1">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  isLoading={saving}
                  onClick={() => void handleSubmit(true)}
                >
                  Reemplazar asignación existente
                </Button>
              </div>
            )}
          </div>
        )}

        <div className="grid gap-3.5 sm:grid-cols-2">
          <DatePicker
            label="Fecha del turno"
            placeholder="YYYY-MM-DD"
            value={shiftDate}
            onChange={setShiftDate}
          />

          <DropdownSelect
            label="Plantilla de turno"
            placeholder="Selecciona turno"
            options={templateOptions}
            value={shiftTemplateId}
            disabled={isEdit}
            onChange={setShiftTemplateId}
          />
        </div>

        {assignmentMode === 'GROUP' ? (
          <DropdownSelect
            label="Grupo asignado"
            placeholder="Selecciona un grupo"
            searchable
            searchPlaceholder="Buscar grupo..."
            options={groupOptions}
            value={mobileGroupId}
            onChange={setMobileGroupId}
          />
        ) : (
          <div className="grid gap-3.5 sm:grid-cols-2">
            <Input
              label="Móvil inicial"
              type="number"
              min={0}
              placeholder="Ej. 129"
              value={rangeStart}
              onChange={(e) => setRangeStart(e.target.value)}
              className="tabular-nums"
            />
            <Input
              label="Móvil final"
              type="number"
              min={0}
              placeholder="Ej. 138"
              value={rangeEnd}
              onChange={(e) => setRangeEnd(e.target.value)}
              className="tabular-nums"
            />
          </div>
        )}

        <Input
          label="Notas (opcional)"
          placeholder="Ej. Cambio por feriado o refuerzo especial"
          maxLength={255}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />

        {!isEdit && (
          <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={overwrite}
              onChange={(e) => setOverwrite(e.target.checked)}
              className="h-4 w-4 shrink-0 accent-[var(--action-primary-bg)] cursor-pointer"
            />
            <span>Reemplazar si ya existe una asignación en esta fecha y turno</span>
          </label>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--border-subtle)] pt-4">
          <div>
            {isEdit && (
              <Button
                type="button"
                variant="danger"
                size="sm"
                isLoading={deleting}
                disabled={saving || deleting}
                onClick={() => void handleDelete()}
                leftIcon={<Trash2 className="h-3.5 w-3.5" />}
              >
                Eliminar
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              variant="secondary"
              onClick={onClose}
              disabled={saving || deleting}
            >
              Cancelar
            </Button>
            <Button
              variant="primary"
              isLoading={saving}
              disabled={saving || deleting}
              onClick={() => void handleSubmit()}
              leftIcon={<Save className="h-4 w-4" strokeWidth={1.9} />}
            >
              {isEdit ? 'Guardar cambios' : 'Guardar asignación'}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
