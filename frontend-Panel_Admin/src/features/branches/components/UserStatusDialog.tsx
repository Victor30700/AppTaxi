import { useEffect, useState } from 'react';
import { AlertTriangle, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { Badge, Button, DropdownSelect, Modal } from '../../../ui';
import { useAuth } from '../../../context/AuthContext';
import { ApiError } from '../../../lib/api-client';
import { formatRoleLabel, formatStatusLabel } from '../../../lib/formatters';
import type { UserStatus, UserSummary } from '../../../types/auth.types';
import { branchesApi } from '../api/branches.api';

export type StatusTargetUser = Pick<
  UserSummary,
  'id' | 'fullName' | 'role' | 'status'
> & {
  email?: string | null;
  phone?: string | null;
};

interface UserStatusDialogProps {
  open: boolean;
  onClose: () => void;
  targetUser: StatusTargetUser | null;
  onUpdated?: (updatedUser: UserSummary) => void;
}

const STATUS_OPTIONS: Array<{
  value: UserStatus;
  label: string;
  description: string;
}> = [
  {
    value: 'ACTIVE',
    label: 'Activa',
    description: 'Puede iniciar sesión normalmente',
  },
  {
    value: 'SUSPENDED',
    label: 'Suspendida',
    description: 'Bloquea el acceso inmediatamente',
  },
  {
    value: 'INACTIVE',
    label: 'Inactiva',
    description: 'Deshabilitada temporalmente',
  },
  {
    value: 'PENDING_VERIFICATION',
    label: 'Pendiente de verificación',
    description: 'Requiere completar verificación',
  },
];

/**
 * Modal reutilizable para ejecutar PATCH /api/v1/users/:id/status con confirmación clara.
 */
export function UserStatusDialog({
  open,
  onClose,
  targetUser,
  onUpdated,
}: UserStatusDialogProps) {
  const { user: currentUser } = useAuth();
  const [nextStatus, setNextStatus] = useState<UserStatus>(
    targetUser?.status ?? 'ACTIVE',
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && targetUser) {
      setNextStatus(targetUser.status);
      setError(null);
    }
  }, [open, targetUser]);

  if (!targetUser) return null;

  const isSelf = currentUser?.id === targetUser.id;
  const willBlockAccess = nextStatus !== 'ACTIVE';

  const handleConfirm = async () => {
    if (isSelf) return;
    setError(null);
    setSubmitting(true);
    try {
      const updated = await branchesApi.updateUserStatus(targetUser.id, {
        status: nextStatus,
      });
      toast.success(
        `Estado de ${updated.fullName} actualizado a "${formatStatusLabel(updated.status)}".`,
      );
      onUpdated?.(updated);
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo cambiar el estado del usuario.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Cambiar estado de cuenta"
      description="Controla si esta cuenta puede iniciar sesión en el sistema."
      size="sm"
    >
      <div className="flex flex-col gap-4">
        <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              {targetUser.fullName}
            </p>
            <Badge
              variant={
                targetUser.status === 'ACTIVE'
                  ? 'success'
                  : targetUser.status === 'PENDING_VERIFICATION'
                    ? 'warning'
                    : 'danger'
              }
            >
              {formatStatusLabel(targetUser.status)}
            </Badge>
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {formatRoleLabel(targetUser.role)}
            {targetUser.email || targetUser.phone
              ? ` · ${targetUser.email ?? targetUser.phone}`
              : ''}
          </p>
        </div>

        {isSelf ? (
          <div className="flex items-start gap-2.5 rounded-[12px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-3.5 text-xs text-[var(--status-danger-text)]">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>No puedes cambiar el estado de tu propia cuenta.</span>
          </div>
        ) : (
          <>
            <DropdownSelect
              label="Nuevo estado"
              value={nextStatus}
              onChange={(val) => setNextStatus(val as UserStatus)}
              options={STATUS_OPTIONS}
              searchable={false}
            />

            {willBlockAccess && (
              <div className="flex items-start gap-2.5 rounded-[14px] border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-3.5 text-xs leading-relaxed text-[var(--status-warning-text)]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Al establecer un estado distinto a <strong>Activa</strong>, la
                  cuenta quedará bloqueada y no podrá iniciar sesión hasta
                  volver a activarla.
                </span>
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="text-xs font-medium text-[var(--status-danger-text)]"
              >
                {error}
              </p>
            )}
          </>
        )}

        <div className="mt-1 flex items-center justify-end gap-2.5">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          {!isSelf && (
            <Button
              variant={willBlockAccess ? 'danger' : 'primary'}
              isLoading={submitting}
              disabled={nextStatus === targetUser.status}
              onClick={handleConfirm}
            >
              Confirmar cambio
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
