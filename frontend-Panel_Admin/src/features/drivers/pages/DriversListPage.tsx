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
    <div className="flex flex-col gap-6 pb-8">
      {/* Encabezado */}
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold tracking-[-0.025em] text-[var(--text-primary)]">
            Conductores
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Directorio y verificación documental · Alcance:{' '}
            <strong className="font-semibold text-[var(--text-primary)]">
              {scopeLabel}
            </strong>
          </p>
        </div>

        <Link to="/drivers/new">
          <Button
            variant="primary"
            leftIcon={<Plus className="h-4 w-4" strokeWidth={2.1} />}
          >
            Nuevo conductor
          </Button>
        </Link>
      </section>

      {/* KPIs reales de la página actual */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-[13px] font-medium text-[var(--text-secondary)]">
              Conductores listados
            </p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="tabular-nums text-[30px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                {drivers.length}
              </span>
              <span className="text-xs text-[var(--text-tertiary)]">
                en página {pageNumber}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-[13px] font-medium text-[var(--text-secondary)]">
              Verificados (CI aprobado)
            </p>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="tabular-nums text-[30px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                {approvedCount}
              </span>
              <Badge variant="success">
                <CheckCircle2 className="h-3 w-3" /> Aprobados
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card variant={pendingCount > 0 ? 'warm' : 'glass'}>
          <CardContent className="p-5">
            <p className="text-[13px] font-medium text-[var(--text-secondary)]">
              Pendientes de revisión
            </p>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="tabular-nums text-[30px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                {pendingCount}
              </span>
              <Badge variant="warning">
                <Clock className="h-3 w-3" /> Por revisar
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-[13px] font-medium text-[var(--text-secondary)]">
              Cuentas activas
            </p>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="tabular-nums text-[30px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                {activeAccountCount}
              </span>
              <span className="text-xs text-[var(--text-tertiary)]">
                habilitadas en Auth
              </span>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Filtros + Tabla Apple Glass */}
      <Card>
        <CardHeader className="gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Listado de conductores</CardTitle>
              <CardDescription>
                Filtra por estado documental, disponibilidad o busca por nombre, CI o celular.
              </CardDescription>
            </div>
            {isFetching && !isLoading && (
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--brand-yellow)]" />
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
                      'rounded-[10px] px-3.5 py-2 text-xs font-semibold transition-all active:scale-[0.97] cursor-pointer',
                      isActive
                        ? 'bg-[var(--brand-yellow)] text-[var(--brand-yellow-ink)] shadow-[var(--brand-yellow-glow)]'
                        : 'glass-pill text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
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
                  strokeWidth={1.75}
                />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Nombre, CI o celular..."
                  aria-label="Buscar conductores"
                  className="glass-pill h-10 w-full rounded-full pl-10 pr-4 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:border-[var(--brand-yellow)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]"
                />
              </div>

              <button
                type="button"
                onClick={() => setOnlyAvailable((prev) => !prev)}
                aria-pressed={onlyAvailable}
                className={cn(
                  'inline-flex h-10 items-center gap-2 rounded-full border px-3.5 text-xs font-semibold transition-all active:scale-[0.97] cursor-pointer',
                  onlyAvailable
                    ? 'border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success-text)]'
                    : 'glass-pill text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                )}
              >
                <UserCheck className="h-3.5 w-3.5" />
                <span>Sin móvil asignado</span>
              </button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-4">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2.5 py-14 text-sm text-[var(--text-secondary)]">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-yellow)]" />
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
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-[11.5px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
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
                          className="group transition-colors hover:bg-[var(--bg-surface-muted)]/70"
                        >
                          <td className="py-3.5 pr-4">
                            <Link
                              to={`/drivers/${driver.id}`}
                              className="flex items-center gap-3"
                            >
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--glass-border-strong)] bg-gradient-to-br from-amber-300 to-amber-500 text-xs font-bold text-[#111311]">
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
                                <p className="truncate font-semibold text-[var(--text-primary)] group-hover:text-[var(--brand-yellow)] transition-colors">
                                  {fullName}
                                </p>
                                <p className="text-[11.5px] text-[var(--text-tertiary)]">
                                  Ver ficha completa para CI, celular y cuota
                                </p>
                              </div>
                            </Link>
                          </td>

                          <td className="tabular-nums px-4 py-3.5 font-semibold text-[var(--text-primary)]">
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
        </CardContent>
      </Card>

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
