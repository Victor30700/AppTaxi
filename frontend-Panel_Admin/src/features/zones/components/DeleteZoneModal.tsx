import { AlertTriangle } from 'lucide-react';
import { Button, Modal } from '../../../ui';
import type { ZoneView } from '../types/zone.types';

interface DeleteZoneModalProps {
  zone: ZoneView | null;
  isDeleting: boolean;
  onClose: () => void;
  onConfirm: (zone: ZoneView) => void;
}

export function DeleteZoneModal({
  zone,
  isDeleting,
  onClose,
  onConfirm,
}: DeleteZoneModalProps) {
  return (
    <Modal
      open={Boolean(zone)}
      onClose={onClose}
      title="Eliminar zona"
      description="Esta acción eliminará el polígono de forma definitiva y no se puede deshacer."
      size="sm"
    >
      {zone && (
        <div className="space-y-5">
          <div className="flex items-start gap-3 rounded-2xl border border-[var(--status-error-border)] bg-[var(--status-error-bg)] px-4 py-3.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-error-text)]" />
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: zone.color }}
                />
                <p className="truncate text-sm font-semibold text-[var(--status-error-text)]">
                  {zone.name}
                </p>
              </div>
              <p className="text-xs leading-relaxed text-[var(--status-error-text)]/90">
                La zona dejará de estar disponible en el mapa de cobertura de la sucursal.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5">
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              disabled={isDeleting}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="danger"
              isLoading={isDeleting}
              onClick={() => onConfirm(zone)}
            >
              Eliminar zona
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
