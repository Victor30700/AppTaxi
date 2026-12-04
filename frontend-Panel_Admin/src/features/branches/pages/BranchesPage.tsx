import { useState } from 'react';
import {
  Building2,
  Check,
  Gauge,
  Info,
  Loader2,
  MapPin,
  Plus,
  ShieldAlert,
  UserPlus,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../../components/ui';
import { useAuth } from '../../../context/AuthContext';
import { useBranch } from '../../../context/BranchContext';
import { cn } from '../../../lib/cn';
import {
  formatDateTimeBo,
  formatStatusLabel,
  formatTariffStrategy,
} from '../../../lib/formatters';
import type { UserSummary } from '../../../types/auth.types';
import { CreateBranchAdminModal } from '../components/CreateBranchAdminModal';
import { CreateBranchModal } from '../components/CreateBranchModal';
import { UserStatusDialog } from '../components/UserStatusDialog';

export function BranchesPage() {
  const { user } = useAuth();
  const {
    branches,
    isLoadingBranches,
    selectedBranchId,
    setSelectedBranchId,
  } = useBranch();

  const isGlobalAdmin = user?.role === 'ADMIN';

  const [createBranchOpen, setCreateBranchOpen] = useState(false);
  const [createAdminOpen, setCreateAdminOpen] = useState(false);
  const [adminTargetBranchId, setAdminTargetBranchId] = useState<string | null>(
    null,
  );
  const [recentAdmins, setRecentAdmins] = useState<UserSummary[]>([]);
  const [statusTargetUser, setStatusTargetUser] = useState<UserSummary | null>(
    null,
  );

  const activeCount = branches.filter((b) => b.isActive).length;
  const taximeterCount = branches.filter(
    (b) => b.tariffStrategy === 'TAXIMETER',
  ).length;
  const zoneCount = branches.filter((b) => b.tariffStrategy === 'ZONE').length;

  const openCreateAdminFor = (branchId?: string | null) => {
    setAdminTargetBranchId(branchId ?? selectedBranchId ?? null);
    setCreateAdminOpen(true);
  };

  return (
    <div className="flex flex-col gap-6 pb-8">
      {/* Encabezado */}
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold tracking-[-0.025em] text-[var(--text-primary)]">
            Sucursales departamentales
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {isGlobalAdmin
              ? 'Gestiona las oficinas regionales en Bolivia, su estrategia de cobro y sus administradores.'
              : 'Visualiza la configuración de tu sucursal asignada.'}
          </p>
        </div>

        {isGlobalAdmin && (
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="secondary"
              leftIcon={<UserPlus className="h-4 w-4" strokeWidth={1.85} />}
              onClick={() => openCreateAdminFor(selectedBranchId)}
              disabled={branches.length === 0}
            >
              Nuevo admin de sucursal
            </Button>
            <Button
              variant="primary"
              leftIcon={<Plus className="h-4 w-4" strokeWidth={2.1} />}
              onClick={() => setCreateBranchOpen(true)}
              disabled={branches.length >= 9}
            >
              Nueva sucursal
            </Button>
          </div>
        )}
      </section>

      {/* KPIs reales */}
      <section className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <p className="text-[13px] font-medium text-[var(--text-secondary)]">
              Sucursales registradas
            </p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="tabular-nums text-[30px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                {branches.length}
              </span>
              <span className="text-xs text-[var(--text-tertiary)]">
                de 9 departamentos
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-[13px] font-medium text-[var(--text-secondary)]">
              Sucursales activas
            </p>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="tabular-nums text-[30px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                {activeCount}
              </span>
              <Badge variant="success">Operativas</Badge>
            </div>
          </CardContent>
        </Card>

        <Card variant="warm">
          <CardContent className="p-5">
            <p className="text-[13px] font-medium text-[var(--text-secondary)]">
              Estrategia tarifaria
            </p>
            <div className="mt-2 flex items-center gap-4 text-sm">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                <Gauge className="h-4 w-4 text-[var(--brand-yellow)]" />
                <span className="tabular-nums">{taximeterCount}</span> Taxímetro
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                <MapPin className="h-4 w-4 text-[var(--status-success-dot)]" />
                <span className="tabular-nums">{zoneCount}</span> Zonas
              </span>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Listado de sucursales */}
      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Directorio de sucursales</CardTitle>
            <CardDescription>
              Datos sincronizados en vivo con GET /api/v1/branches.
            </CardDescription>
          </div>
          {isGlobalAdmin && selectedBranchId && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelectedBranchId(null)}
            >
              Mostrar todas en espacio de trabajo
            </Button>
          )}
        </CardHeader>

        <CardContent className="pt-4">
          {isLoadingBranches ? (
            <div className="flex items-center justify-center gap-2.5 py-12 text-sm text-[var(--text-secondary)]">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-yellow)]" />
              <span>Cargando sucursales...</span>
            </div>
          ) : branches.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
              <Building2 className="h-9 w-9 text-[var(--text-tertiary)]" />
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  No hay sucursales registradas
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Crea tu primera sucursal departamental para comenzar a operar.
                </p>
              </div>
              {isGlobalAdmin && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setCreateBranchOpen(true)}
                >
                  Crear primera sucursal
                </Button>
              )}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {branches.map((branch) => {
                const isSelected = selectedBranchId === branch.id;
                return (
                  <div
                    key={branch.id}
                    className={cn(
                      'flex flex-col justify-between gap-4 rounded-[16px] border p-5 transition-all',
                      isSelected
                        ? 'border-[var(--brand-yellow)]/60 bg-[var(--brand-yellow)]/[0.06] shadow-[0_0_0_1px_rgba(245,197,24,0.25)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] hover:border-[var(--glass-border-strong)]',
                    )}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="tabular-nums flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[var(--brand-yellow)]/15 text-sm font-bold text-[var(--brand-yellow)] border border-[var(--brand-yellow)]/30">
                            {branch.departmentCode}
                          </div>
                          <div>
                            <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">
                              {branch.name}
                            </h3>
                            <p className="text-xs text-[var(--text-secondary)]">
                              {formatTariffStrategy(branch.tariffStrategy)}
                            </p>
                          </div>
                        </div>

                        <Badge variant={branch.isActive ? 'success' : 'neutral'}>
                          {branch.isActive ? 'Activa' : 'Inactiva'}
                        </Badge>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-[var(--border-row)] pt-3 text-xs text-[var(--text-tertiary)]">
                        <span>Creada</span>
                        <span className="tabular-nums">
                          {formatDateTimeBo(branch.createdAt)}
                        </span>
                      </div>
                    </div>

                    {isGlobalAdmin && (
                      <div className="flex items-center gap-2">
                        <Button
                          variant={isSelected ? 'primary' : 'secondary'}
                          size="sm"
                          className="flex-1"
                          leftIcon={
                            isSelected ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : undefined
                          }
                          onClick={() =>
                            setSelectedBranchId(isSelected ? null : branch.id)
                          }
                        >
                          {isSelected ? 'En foco' : 'Enfocar sucursal'}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          leftIcon={<UserPlus className="h-3.5 w-3.5" />}
                          onClick={() => openCreateAdminFor(branch.id)}
                        >
                          Admin
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Bandeja de administradores creados en esta sesión + nota transparente de brecha backend */}
      {isGlobalAdmin && (
        <Card>
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Administradores de sucursal</CardTitle>
              <CardDescription>
                Alta de cuentas regionales (`BRANCH_ADMIN`) y control de estado en Supabase Auth.
              </CardDescription>
            </div>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<UserPlus className="h-3.5 w-3.5" />}
              onClick={() => openCreateAdminFor(selectedBranchId)}
            >
              Crear BRANCH_ADMIN
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 pt-4">
            {recentAdmins.length > 0 && (
              <div className="grid gap-3 md:grid-cols-2">
                {recentAdmins.map((adminUser) => {
                  const assignedBranch = branches.find(
                    (b) => b.id === adminUser.branchId,
                  );
                  return (
                    <div
                      key={adminUser.id}
                      className="flex items-center justify-between gap-3 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-4"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                            {adminUser.fullName}
                          </p>
                          <Badge
                            variant={
                              adminUser.status === 'ACTIVE'
                                ? 'success'
                                : adminUser.status === 'PENDING_VERIFICATION'
                                  ? 'warning'
                                  : 'danger'
                            }
                          >
                            {formatStatusLabel(adminUser.status)}
                          </Badge>
                        </div>
                        <p className="mt-1 truncate text-xs text-[var(--text-secondary)]">
                          {adminUser.email} ·{' '}
                          <span className="tabular-nums">{adminUser.phone}</span>
                        </p>
                        {assignedBranch && (
                          <p className="mt-0.5 text-[11px] text-[var(--text-tertiary)]">
                            {assignedBranch.name} ({assignedBranch.departmentCode})
                          </p>
                        )}
                      </div>

                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={<ShieldAlert className="h-3.5 w-3.5" />}
                        onClick={() => setStatusTargetUser(adminUser)}
                      >
                        Estado
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex items-start gap-2.5 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-3 text-xs leading-relaxed text-[var(--text-secondary)]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-yellow)]" />
              <span>
                Los administradores nuevos que crees aquí aparecen de inmediato
                con control de estado (<code>PATCH /users/:id/status</code>). El
                listado histórico completo se conectará automáticamente cuando el
                backend habilite <code>GET /api/v1/users/branch-admins</code>.
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Modales */}
      <CreateBranchModal
        open={createBranchOpen}
        onClose={() => setCreateBranchOpen(false)}
        existingBranches={branches}
      />

      <CreateBranchAdminModal
        open={createAdminOpen}
        onClose={() => setCreateAdminOpen(false)}
        branches={branches}
        defaultBranchId={adminTargetBranchId}
        onCreated={(created) =>
          setRecentAdmins((prev) => [created, ...prev])
        }
      />

      <UserStatusDialog
        open={Boolean(statusTargetUser)}
        onClose={() => setStatusTargetUser(null)}
        targetUser={statusTargetUser}
        onUpdated={(updated) =>
          setRecentAdmins((prev) =>
            prev.map((item) => (item.id === updated.id ? updated : item)),
          )
        }
      />
    </div>
  );
}
