import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  Check,
  Gauge,
  KeyRound,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Plus,
  Search,
  ShieldAlert,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CursorPaginationBar,
} from '../../../components/ui';
import { useAuth } from '../../../context/AuthContext';
import { useBranch } from '../../../context/BranchContext';
import { useCursorPagination } from '../../../hooks/useCursorPagination';
import { useDebounce } from '../../../hooks/useDebounce';
import { cn } from '../../../lib/cn';
import {
  formatDateTimeBo,
  formatStatusLabel,
  formatTariffStrategy,
  getInitials,
} from '../../../lib/formatters';
import type { UserStatus } from '../../../types/auth.types';
import type { BranchAdminListItem } from '../../../types/branch.types';
import { branchesApi } from '../api/branches.api';
import { CreateBranchAdminModal } from '../components/CreateBranchAdminModal';
import { CreateBranchModal } from '../components/CreateBranchModal';
import {
  UserStatusDialog,
  type StatusTargetUser,
} from '../components/UserStatusDialog';

const ADMIN_STATUS_TABS: Array<{
  value: UserStatus | 'ALL';
  label: string;
}> = [
  { value: 'ALL', label: 'Todos' },
  { value: 'ACTIVE', label: 'Activos' },
  { value: 'SUSPENDED', label: 'Suspendidos' },
  { value: 'INACTIVE', label: 'Inactivos' },
  { value: 'PENDING_VERIFICATION', label: 'Pendientes' },
];

function getStatusBadgeVariant(
  status: UserStatus,
): 'success' | 'warning' | 'danger' | 'neutral' {
  switch (status) {
    case 'ACTIVE':
      return 'success';
    case 'PENDING_VERIFICATION':
      return 'warning';
    case 'SUSPENDED':
      return 'danger';
    default:
      return 'neutral';
  }
}

function formatAdminPhone(admin: BranchAdminListItem): string {
  if (admin.phoneCountryCode && admin.phoneNumber) {
    return `${admin.phoneCountryCode} ${admin.phoneNumber}`;
  }
  return admin.phone;
}

export function BranchesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const {
    branches,
    isLoadingBranches,
    selectedBranch,
    selectedBranchId,
    setSelectedBranchId,
  } = useBranch();

  const isGlobalAdmin = user?.role === 'ADMIN';

  const [createBranchOpen, setCreateBranchOpen] = useState(false);
  const [createAdminOpen, setCreateAdminOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<UserStatus | 'ALL'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 300);
  const [statusTargetUser, setStatusTargetUser] =
    useState<StatusTargetUser | null>(null);

  const filterKey = JSON.stringify({
    branchId: selectedBranchId ?? 'all',
    statusFilter,
    search: debouncedSearch,
  });

  const { cursor, limit, pageNumber, goToNext, goToPrev, changeLimit } =
    useCursorPagination(filterKey, 25);

  const {
    data: adminsResponse,
    isLoading: isLoadingAdmins,
    isFetching: isFetchingAdmins,
  } = useQuery({
    queryKey: [
      'branch-admins',
      {
        branchId: selectedBranchId ?? 'all',
        status: statusFilter,
        search: debouncedSearch,
        cursor: cursor ?? 'first',
        limit,
      },
    ],
    queryFn: () =>
      branchesApi.listBranchAdmins({
        branchId: selectedBranchId ?? undefined,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        search: debouncedSearch || undefined,
        cursor,
        limit,
      }),
    enabled: isGlobalAdmin,
    placeholderData: (previous) => previous,
  });

  const branchAdmins = adminsResponse?.data ?? [];
  const pagination = adminsResponse?.pagination;

  const activeCount = branches.filter((b) => b.isActive).length;
  const taximeterCount = branches.filter(
    (b) => b.tariffStrategy === 'TAXIMETER',
  ).length;
  const zoneCount = branches.filter((b) => b.tariffStrategy === 'ZONE').length;

  const openStatusDialogFor = (admin: BranchAdminListItem) => {
    setStatusTargetUser({
      id: admin.id,
      fullName: `${admin.firstName} ${admin.lastName}`.trim(),
      role: 'BRANCH_ADMIN',
      status: admin.status,
      email: admin.email,
      phone: formatAdminPhone(admin),
    });
  };

  return (
    <div className="flex flex-col gap-6 pb-8">
      {/* Encabezado */}
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold tracking-[-0.03em] text-[var(--text-primary)]">
            Sucursales
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {isGlobalAdmin
              ? 'Oficinas departamentales, tarifas y administradores regionales.'
              : 'Visualiza la configuración de tu sucursal asignada.'}
          </p>
        </div>

        {isGlobalAdmin && (
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="secondary"
              leftIcon={<UserPlus className="h-4 w-4" strokeWidth={1.85} />}
              onClick={() => setCreateAdminOpen(true)}
              disabled={branches.length === 0}
            >
              Agregar administrador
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

      {/* KPIs Bento */}
      <section className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[13px] font-medium text-[var(--text-secondary)]">
                Sucursales registradas
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]">
                <Building2 className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="tabular-nums text-[30px] font-bold tracking-[-0.03em] text-[var(--text-primary)]">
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
            <div className="flex items-center justify-between gap-2">
              <p className="text-[13px] font-medium text-[var(--text-secondary)]">
                Sucursales activas
              </p>
              <Badge variant="success">Operativas</Badge>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="tabular-nums text-[30px] font-bold tracking-[-0.03em] text-[var(--text-primary)]">
                {activeCount}
              </span>
              <span className="text-xs text-[var(--text-tertiary)]">
                en servicio
              </span>
            </div>
          </CardContent>
        </Card>

        <Card variant="warm">
          <CardContent className="p-5">
            <p className="text-[13px] font-medium text-[var(--text-secondary)]">
              Estrategia tarifaria
            </p>
            <div className="mt-3.5 flex flex-wrap items-center gap-3 text-sm">
              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 font-semibold text-[var(--text-primary)]">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#DBF168] text-[#0B0B0D]">
                  <Gauge className="h-3 w-3" />
                </span>
                <span className="tabular-nums">{taximeterCount}</span>
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Taxímetro
                </span>
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 font-semibold text-[var(--text-primary)]">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#8FD9BF] text-[#0B0B0D]">
                  <MapPin className="h-3 w-3" />
                </span>
                <span className="tabular-nums">{zoneCount}</span>
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Zonas
                </span>
              </span>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Directorio de sucursales */}
      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Directorio de sucursales</CardTitle>
            <CardDescription>
              {isGlobalAdmin
                ? 'Enfoca una sucursal para filtrar los módulos y administradores.'
                : 'Información general de tu oficina departamental.'}
            </CardDescription>
          </div>
          {isGlobalAdmin && selectedBranchId && (
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<X className="h-3.5 w-3.5" />}
              onClick={() => setSelectedBranchId(null)}
            >
              Ver todas
            </Button>
          )}
        </CardHeader>

        <CardContent className="pt-4">
          {isLoadingBranches ? (
            <div className="flex items-center justify-center gap-2.5 py-12 text-sm text-[var(--text-secondary)]">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--text-primary)]" />
              <span>Cargando sucursales...</span>
            </div>
          ) : branches.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--bg-surface-muted)] text-[var(--text-tertiary)]">
                <Building2 className="h-6 w-6" />
              </span>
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
                      'flex flex-col justify-between gap-4 rounded-[20px] border p-5 transition-all',
                      isSelected
                        ? 'border-[var(--action-primary-bg)] bg-[var(--bg-surface)] ring-1 ring-[var(--action-primary-bg)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] hover:border-[var(--border-strong)]',
                    )}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div
                            className={cn(
                              'tabular-nums flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] text-sm font-bold transition-colors',
                              isSelected
                                ? 'bg-[#0B0B0D] text-[#DBF168]'
                                : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)]',
                            )}
                          >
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
                        <span>Registrada</span>
                        <span className="tabular-nums">
                          {formatDateTimeBo(branch.createdAt)}
                        </span>
                      </div>
                    </div>

                    {isGlobalAdmin && (
                      <Button
                        variant={isSelected ? 'primary' : 'secondary'}
                        size="sm"
                        className="w-full"
                        leftIcon={
                          isSelected ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : undefined
                        }
                        onClick={() =>
                          setSelectedBranchId(isSelected ? null : branch.id)
                        }
                      >
                        {isSelected ? 'Sucursal enfocada' : 'Enfocar sucursal'}
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Listado de administradores de sucursal (GET /api/v1/users/branch-admins) */}
      {isGlobalAdmin && (
        <Card>
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <div>
                <CardTitle>Administradores de sucursal</CardTitle>
                <CardDescription>
                  Cuentas responsables de la gestión operativa en cada oficina.
                </CardDescription>
              </div>
              {selectedBranch && (
                <Badge variant="info">
                  {selectedBranch.departmentCode} · {selectedBranch.name}
                </Badge>
              )}
            </div>
            {isFetchingAdmins && !isLoadingAdmins && (
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-tertiary)]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Actualizando...
              </span>
            )}
          </CardHeader>

          <CardContent className="flex flex-col gap-4 pt-4">
            {/* Buscador y filtros por estado */}
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative w-full lg:max-w-sm">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-tertiary)]"
                  strokeWidth={1.8}
                />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar por nombre, correo o celular..."
                  aria-label="Buscar administradores de sucursal"
                  className="h-[42px] w-full rounded-full border border-[var(--border-input)] bg-[var(--bg-input)] pl-10 pr-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] transition-colors focus:border-[var(--action-primary-bg)] focus:outline-none"
                />
              </div>

              <div
                className="flex flex-wrap items-center gap-1.5"
                role="tablist"
                aria-label="Filtrar administradores por estado"
              >
                {ADMIN_STATUS_TABS.map((tab) => {
                  const active = statusFilter === tab.value;
                  return (
                    <button
                      key={tab.value}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setStatusFilter(tab.value)}
                      className={cn(
                        'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                        active
                          ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-ink)] shadow-sm'
                          : 'border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                      )}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tabla / Tarjetas */}
            {isLoadingAdmins ? (
              <div className="flex items-center justify-center gap-2.5 py-12 text-sm text-[var(--text-secondary)]">
                <Loader2 className="h-4 w-4 animate-spin text-[var(--text-primary)]" />
                <span>Cargando administradores...</span>
              </div>
            ) : branchAdmins.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2.5 rounded-[18px] border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] py-12 text-center px-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--bg-surface)] text-[var(--text-tertiary)] border border-[var(--border-subtle)]">
                  <Users className="h-5 w-5" />
                </span>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  No se encontraron administradores
                </p>
                <p className="max-w-sm text-xs text-[var(--text-secondary)]">
                  {searchTerm || statusFilter !== 'ALL' || selectedBranch
                    ? 'Prueba ajustando los filtros o mostrando todas las sucursales.'
                    : 'Usa el botón "Agregar administrador" en la parte superior para registrar el primero.'}
                </p>
              </div>
            ) : (
              <>
                {/* Vista móvil */}
                <div className="flex flex-col gap-3 md:hidden">
                  {branchAdmins.map((admin) => {
                    const fullName = `${admin.firstName} ${admin.lastName}`.trim();
                    return (
                      <div
                        key={admin.id}
                        className="flex flex-col gap-3 rounded-[18px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0B0B0D] text-xs font-bold text-[#DBF168]">
                              {getInitials(fullName)}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                                {fullName}
                              </p>
                              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                                {admin.branchDepartmentCode} · {admin.branchName}
                              </p>
                            </div>
                          </div>

                          <Badge variant={getStatusBadgeVariant(admin.status)}>
                            {formatStatusLabel(admin.status)}
                          </Badge>
                        </div>

                        <div className="flex flex-col gap-1 text-xs text-[var(--text-secondary)]">
                          <span className="inline-flex items-center gap-1.5 truncate">
                            <Mail className="h-3.5 w-3.5 shrink-0 text-[var(--text-tertiary)]" />
                            <span className="truncate">{admin.email}</span>
                          </span>
                          <span className="inline-flex items-center gap-1.5 tabular-nums">
                            <Phone className="h-3.5 w-3.5 shrink-0 text-[var(--text-tertiary)]" />
                            <span>{formatAdminPhone(admin)}</span>
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 border-t border-[var(--border-row)] pt-3">
                          {admin.mustChangePassword ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-tertiary)]">
                              <KeyRound className="h-3 w-3" />
                              Clave temporal pendiente
                            </span>
                          ) : (
                            <span className="text-[11px] text-[var(--text-tertiary)] tabular-nums">
                              {admin.lastLoginAt
                                ? `Último acceso: ${formatDateTimeBo(admin.lastLoginAt)}`
                                : 'Sin ingresos aún'}
                            </span>
                          )}

                          <Button
                            variant="secondary"
                            size="sm"
                            leftIcon={<ShieldAlert className="h-3.5 w-3.5" />}
                            onClick={() => openStatusDialogFor(admin)}
                          >
                            Estado
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Vista escritorio */}
                <div className="hidden overflow-x-auto rounded-[18px] border border-[var(--border-subtle)] md:block">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[11.5px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                        <th className="px-4 py-3">Administrador</th>
                        <th className="px-4 py-3">Sucursal</th>
                        <th className="px-4 py-3">Contacto</th>
                        <th className="px-4 py-3">Estado</th>
                        <th className="px-4 py-3 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-row)] bg-[var(--bg-surface)] text-sm">
                      {branchAdmins.map((admin) => {
                        const fullName = `${admin.firstName} ${admin.lastName}`.trim();
                        return (
                          <tr
                            key={admin.id}
                            className="transition-colors hover:bg-[var(--bg-surface-muted)]/60"
                          >
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-3">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0B0B0D] text-xs font-bold text-[#DBF168]">
                                  {getInitials(fullName)}
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate font-semibold text-[var(--text-primary)]">
                                    {fullName}
                                  </p>
                                  <p className="mt-0.5 text-xs text-[var(--text-tertiary)] tabular-nums">
                                    {admin.mustChangePassword
                                      ? 'Clave temporal pendiente'
                                      : admin.lastLoginAt
                                        ? `Último acceso: ${formatDateTimeBo(admin.lastLoginAt)}`
                                        : `Alta: ${formatDateTimeBo(admin.createdAt)}`}
                                  </p>
                                </div>
                              </div>
                            </td>

                            <td className="px-4 py-3.5">
                              <span className="inline-flex items-center gap-2 text-[13px] font-medium text-[var(--text-primary)]">
                                <span className="tabular-nums rounded-md bg-[var(--bg-surface-muted)] px-2 py-0.5 text-[11px] font-bold text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                                  {admin.branchDepartmentCode}
                                </span>
                                <span>{admin.branchName}</span>
                              </span>
                            </td>

                            <td className="px-4 py-3.5">
                              <p className="text-[13px] text-[var(--text-primary)]">
                                {admin.email}
                              </p>
                              <p className="mt-0.5 text-xs text-[var(--text-secondary)] tabular-nums">
                                {formatAdminPhone(admin)}
                              </p>
                            </td>

                            <td className="px-4 py-3.5">
                              <Badge variant={getStatusBadgeVariant(admin.status)}>
                                {formatStatusLabel(admin.status)}
                              </Badge>
                            </td>

                            <td className="px-4 py-3.5 text-right">
                              <Button
                                variant="secondary"
                                size="sm"
                                leftIcon={<ShieldAlert className="h-3.5 w-3.5" />}
                                onClick={() => openStatusDialogFor(admin)}
                              >
                                Estado
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {pagination && (
                  <CursorPaginationBar
                    pageNumber={pageNumber}
                    limit={limit}
                    hasMore={pagination.hasMore}
                    itemCount={branchAdmins.length}
                    isFetching={isFetchingAdmins}
                    onPrev={goToPrev}
                    onNext={() => goToNext(pagination.nextCursor)}
                    onLimitChange={changeLimit}
                  />
                )}
              </>
            )}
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
        defaultBranchId={selectedBranchId}
      />

      <UserStatusDialog
        open={Boolean(statusTargetUser)}
        onClose={() => setStatusTargetUser(null)}
        targetUser={statusTargetUser}
        onUpdated={() => {
          void queryClient.invalidateQueries({ queryKey: ['branch-admins'] });
        }}
      />
    </div>
  );
}
