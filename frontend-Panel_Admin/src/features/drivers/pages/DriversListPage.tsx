import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  UserCheck,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Button, CursorPaginationBar } from '../../../components/ui';
import { useAuth } from '../../../context/AuthContext';
import { useBranch } from '../../../context/BranchContext';
import { useCursorPagination } from '../../../hooks/useCursorPagination';
import { useDebounce } from '../../../hooks/useDebounce';
import { cn } from '../../../lib/cn';
import {
  formatDriverCi,
  formatStatusLabel,
  formatVerificationStatus,
  getInitials,
} from '../../../lib/formatters';
import type { VerificationStatus } from '../../../types/driver.types';
import {
  UserStatusDialog,
  type StatusTargetUser,
} from '../../branches/components/UserStatusDialog';
import { driversApi } from '../api/drivers.api';

const STATUS_TABS: Array<{
  value: VerificationStatus | 'ALL';
  label: string;
}> = [
  { value: 'ALL', label: 'Todos' },
  { value: 'PENDING', label: 'Pendientes' },
  { value: 'APPROVED', label: 'Aprobados' },
  { value: 'REJECTED', label: 'Rechazados' },
];

export function DriversListPage() {
  const { user } = useAuth();
  const { selectedBranch, selectedBranchId } = useBranch();
  const queryClient = useQueryClient();

  const isGlobalAdmin = user?.role === 'ADMIN';

  const [verificationFilter, setVerificationFilter] = useState<
    VerificationStatus | 'ALL'
  >('ALL');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 300);
  const [statusTargetUser, setStatusTargetUser] =
    useState<StatusTargetUser | null>(null);

  const effectiveBranchParam = isGlobalAdmin ? selectedBranchId : undefined;
  const filterKey = JSON.stringify({
    branchId: effectiveBranchParam ?? 'all',
    verificationFilter,
    onlyAvailable,
    search: debouncedSearch,
  });

  const { cursor, limit, pageNumber, goToNext, goToPrev, changeLimit } =
    useCursorPagination(filterKey, 25);

  const { data: response, isLoading, isFetching } = useQuery({
    queryKey: [
      'drivers',
      {
        branchId: effectiveBranchParam ?? 'all',
        verificationStatus: verificationFilter,
        onlyAvailable,
        search: debouncedSearch,
        cursor: cursor ?? 'first',
        limit,
      },
    ],
    queryFn: () =>
      driversApi.listDrivers({
        branchId: effectiveBranchParam,
        verificationStatus:
          verificationFilter === 'ALL' ? null : verificationFilter,
        onlyAvailable,
        search: debouncedSearch,
        cursor,
        limit,
      }),
    staleTime: 60_000,
  });

  const drivers = response?.data ?? [];
  const pagination = response?.pagination;

  const approvedCount = drivers.filter(
    (d) => d.verificationStatus === 'APPROVED',
  ).length;
  const pendingCount = drivers.filter(
    (d) => d.verificationStatus === 'PENDING',
  ).length;
  const activeAccountCount = drivers.filter(
    (d) => d.status === 'ACTIVE',
  ).length;

  const scopeLabel = selectedBranch
    ? `${selectedBranch.name} (${selectedBranch.departmentCode})`
    : 'Todas las sucursales';

  return (
    <div className="flex flex-col gap-5 pb-8 sm:gap-6">
      {/* Encabezado */}
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-bold tracking-[-0.03em] text-[var(--text-primary)] sm:text-[28px]">
            Conductores
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)] sm:text-sm">
            Directorio y verificación documental ·{' '}
            <strong className="font-semibold text-[var(--text-primary)]">
              {scopeLabel}
            </strong>
          </p>
        </div>

        <Link to="/drivers/new">
          <Button
            variant="primary"
            size="md"
            leftIcon={<Plus className="h-4 w-4" strokeWidth={2.2} />}
          >
            Nuevo conductor
          </Button>
        </Link>
      </section>

      {/* 4 KPIs Bento armonizados con la paleta oficial */}
      <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="bento-card flex flex-col justify-between rounded-[22px] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center rounded-full bg-[#688AF1] px-2.5 py-0.5 text-[11px] font-semibold text-white">
              Total
            </span>
            <Users className="h-4 w-4 text-[var(--text-tertiary)]" strokeWidth={1.85} />
          </div>
          <div className="mt-4">
            <span className="tabular-nums block text-[28px] font-bold leading-none tracking-[-0.03em] text-[var(--text-primary)] sm:text-[32px]">
              {drivers.length}
            </span>
            <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
              Página {pageNumber}
            </p>
          </div>
        </div>

        <div className="bento-card flex flex-col justify-between rounded-[22px] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center rounded-full bg-[#8FD9BF] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B0B0D]">
              Aprobados
            </span>
            <CheckCircle2 className="h-4 w-4 text-[var(--text-tertiary)]" strokeWidth={1.85} />
          </div>
          <div className="mt-4">
            <span className="tabular-nums block text-[28px] font-bold leading-none tracking-[-0.03em] text-[var(--text-primary)] sm:text-[32px]">
              {approvedCount}
            </span>
            <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
              CI verificado
            </p>
          </div>
        </div>

        <div className="bento-card flex flex-col justify-between rounded-[22px] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center rounded-full bg-[#DBF168] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B0B0D]">
              Por revisar
            </span>
            <Clock className="h-4 w-4 text-[var(--text-tertiary)]" strokeWidth={1.85} />
          </div>
          <div className="mt-4">
            <span className="tabular-nums block text-[28px] font-bold leading-none tracking-[-0.03em] text-[var(--text-primary)] sm:text-[32px]">
              {pendingCount}
            </span>
            <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
              Pendientes de revisión
            </p>
          </div>
        </div>

        <div className="bento-card flex flex-col justify-between rounded-[22px] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center rounded-full bg-[#8E86C6] px-2.5 py-0.5 text-[11px] font-semibold text-white">
              Activas
            </span>
            <UserCheck className="h-4 w-4 text-[var(--text-tertiary)]" strokeWidth={1.85} />
          </div>
          <div className="mt-4">
            <span className="tabular-nums block text-[28px] font-bold leading-none tracking-[-0.03em] text-[var(--text-primary)] sm:text-[32px]">
              {activeAccountCount}
            </span>
            <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
              Cuentas habilitadas
            </p>
          </div>
        </div>
      </section>

      {/* Filtros + Listado */}
      <section className="bento-card overflow-hidden rounded-[26px] p-5 sm:p-6">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                Listado de conductores
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Filtra por estado documental o busca por nombre, CI o celular.
              </p>
            </div>
            {isFetching && !isLoading && (
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#688AF1]" />
                Actualizando...
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {STATUS_TABS.map((tab) => {
                const isActive = verificationFilter === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => setVerificationFilter(tab.value)}
                    className={cn(
                      'rounded-full px-3.5 py-2 text-xs font-semibold transition-all active:scale-[0.97] cursor-pointer',
                      isActive
                        ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-ink)] shadow-[var(--action-primary-shadow)]'
                        : 'border border-[var(--border-subtle)] bg-[var(--bg-card-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]',
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative w-full sm:w-64">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-tertiary)]"
                  strokeWidth={1.85}
                />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Nombre, CI o celular..."
                  aria-label="Buscar conductores"
                  className="h-10 w-full rounded-full border border-[var(--border-input)] bg-[var(--bg-input)] pl-10 pr-4 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] transition-colors focus:border-[var(--focus-border)] focus:bg-[var(--bg-input-focus)] focus:outline-none focus:ring-4 focus:ring-[var(--focus-ring)]"
                />
              </div>

              <button
                type="button"
                onClick={() => setOnlyAvailable((prev) => !prev)}
                aria-pressed={onlyAvailable}
                className={cn(
                  'inline-flex h-10 items-center gap-2 rounded-full border px-3.5 text-xs font-semibold transition-all active:scale-[0.97] cursor-pointer',
                  onlyAvailable
                    ? 'border-[#8FD9BF]/70 bg-[#8FD9BF]/30 text-[#0F5132] dark:bg-[#8FD9BF]/18 dark:text-[#8FD9BF]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-card-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]',
                )}
              >
                <UserCheck className="h-3.5 w-3.5" />
                <span>Sin móvil asignado</span>
              </button>
            </div>
          </div>
        </div>

        <div className="mt-5">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2.5 py-14 text-sm text-[var(--text-secondary)]">
              <Loader2 className="h-4 w-4 animate-spin text-[#688AF1]" />
              <span>Cargando conductores...</span>
            </div>
          ) : drivers.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-14 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-tertiary)]">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  No se encontraron conductores
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Prueba ajustando los filtros o registra un nuevo conductor.
                </p>
              </div>
              <Link to="/drivers/new">
                <Button variant="primary" size="sm">
                  Registrar conductor
                </Button>
              </Link>
            </div>
          ) : (
            <>
              {/* Vista móvil en tarjetas */}
              <div className="flex flex-col gap-3 sm:hidden">
                {drivers.map((driver) => {
                  const fullName =
                    `${driver.firstName} ${driver.lastName}`.trim();
                  const ciFormatted = formatDriverCi(
                    driver.ciNumber,
                    driver.ciComplement,
                    driver.ciIssuedDept,
                  );
                  const verifyVariant =
                    driver.verificationStatus === 'APPROVED'
                      ? 'success'
                      : driver.verificationStatus === 'PENDING'
                        ? 'warning'
                        : 'danger';
                  const accountVariant =
                    driver.status === 'ACTIVE'
                      ? 'success'
                      : driver.status === 'PENDING_VERIFICATION'
                        ? 'warning'
                        : 'danger';

                  return (
                    <div
                      key={driver.id}
                      className="rounded-[18px] border border-[var(--border-subtle)] bg-[var(--bg-card-subtle)] p-4"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#DBF168] text-xs font-bold text-[#0B0B0D]">
                          {driver.avatarUrl ? (
                            <img
                              src={driver.avatarUrl}
                              alt={fullName}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            getInitials(fullName)
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                            {fullName}
                          </p>
                          <p className="tabular-nums text-xs text-[var(--text-secondary)]">
                            CI {ciFormatted}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <Badge variant={verifyVariant}>
                          {formatVerificationStatus(driver.verificationStatus)}
                        </Badge>
                        <Badge variant={accountVariant}>
                          {formatStatusLabel(driver.status)}
                        </Badge>
                      </div>

                      <div className="mt-3 flex items-center justify-end gap-1.5 border-t border-[var(--border-subtle)] pt-3">
                        <Link to={`/drivers/${driver.id}`}>
                          <Button
                            variant="secondary"
                            size="sm"
                            leftIcon={<Eye className="h-3.5 w-3.5" />}
                          >
                            Revisar
                          </Button>
                        </Link>
                        <Link to={`/drivers/${driver.id}/edit`}>
                          <Button
                            variant="ghost"
                            size="sm"
                            leftIcon={<Pencil className="h-3.5 w-3.5" />}
                          >
                            Editar
                          </Button>
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Vista escritorio/tablet en tabla */}
              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full min-w-[680px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                      <th className="py-3 pr-4">Conductor</th>
                      <th className="px-4 py-3">CI / Expedido</th>
                      <th className="px-4 py-3">Verificación</th>
                      <th className="px-4 py-3">Cuenta</th>
                      <th className="py-3 pl-4 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-row)] text-[13.5px]">
                    {drivers.map((driver) => {
                      const fullName =
                        `${driver.firstName} ${driver.lastName}`.trim();
                      const ciFormatted = formatDriverCi(
                        driver.ciNumber,
                        driver.ciComplement,
                        driver.ciIssuedDept,
                      );

                      const verifyVariant =
                        driver.verificationStatus === 'APPROVED'
                          ? 'success'
                          : driver.verificationStatus === 'PENDING'
                            ? 'warning'
                            : 'danger';

                      const accountVariant =
                        driver.status === 'ACTIVE'
                          ? 'success'
                          : driver.status === 'PENDING_VERIFICATION'
                            ? 'warning'
                            : 'danger';

                      return (
                        <tr
                          key={driver.id}
                          className="group transition-colors hover:bg-[var(--bg-surface-muted)]/60"
                        >
                          <td className="py-3.5 pr-4">
                            <Link
                              to={`/drivers/${driver.id}`}
                              className="flex items-center gap-3"
                            >
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#DBF168] text-xs font-bold text-[#0B0B0D]">
                                {driver.avatarUrl ? (
                                  <img
                                    src={driver.avatarUrl}
                                    alt={fullName}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  getInitials(fullName)
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-[var(--text-primary)] transition-colors group-hover:text-[#688AF1]">
                                  {fullName}
                                </p>
                              </div>
                            </Link>
                          </td>

                          <td className="tabular-nums px-4 py-3.5 font-medium text-[var(--text-secondary)]">
                            {ciFormatted}
                          </td>

                          <td className="px-4 py-3.5">
                            <Badge variant={verifyVariant}>
                              {formatVerificationStatus(
                                driver.verificationStatus,
                              )}
                            </Badge>
                          </td>

                          <td className="px-4 py-3.5">
                            <Badge variant={accountVariant}>
                              {formatStatusLabel(driver.status)}
                            </Badge>
                          </td>

                          <td className="py-3.5 pl-4 text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <Link to={`/drivers/${driver.id}`}>
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  leftIcon={<Eye className="h-3.5 w-3.5" />}
                                >
                                  Revisar
                                </Button>
                              </Link>
                              <Link to={`/drivers/${driver.id}/edit`}>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  title="Editar conductor"
                                  aria-label={`Editar a ${fullName}`}
                                  leftIcon={<Pencil className="h-3.5 w-3.5" />}
                                >
                                  Editar
                                </Button>
                              </Link>
                              <Button
                                variant="ghost"
                                size="sm"
                                title="Cambiar estado de cuenta"
                                aria-label={`Cambiar estado de ${fullName}`}
                                leftIcon={<ShieldAlert className="h-3.5 w-3.5" />}
                                onClick={() =>
                                  setStatusTargetUser({
                                    id: driver.id,
                                    fullName,
                                    role: 'DRIVER',
                                    status: driver.status,
                                    email: `CI ${ciFormatted}`,
                                  })
                                }
                              >
                                Estado
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <CursorPaginationBar
                itemCount={drivers.length}
                pageNumber={pageNumber}
                limit={limit}
                hasMore={Boolean(pagination?.hasMore)}
                isFetching={isFetching}
                onPrev={goToPrev}
                onNext={() => goToNext(pagination?.nextCursor)}
                onLimitChange={changeLimit}
              />
            </>
          )}
        </div>
      </section>

      <UserStatusDialog
        open={Boolean(statusTargetUser)}
        onClose={() => setStatusTargetUser(null)}
        targetUser={statusTargetUser}
        onUpdated={() => {
          void queryClient.invalidateQueries({ queryKey: ['drivers'] });
        }}
      />
    </div>
  );
}
