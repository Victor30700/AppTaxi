import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  CarFront,
  CheckCircle2,
  Clock,
  Eye,
  Handshake,
  Loader2,
  Radio,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Button } from '../../../components/ui';
import { useAuth } from '../../../context/AuthContext';
import { useBranch } from '../../../context/BranchContext';
import {
  formatDriverCi,
  formatTariffStrategy,
  getInitials,
} from '../../../lib/formatters';
import { driversApi } from '../../drivers/api/drivers.api';
import { mobileUnitsApi } from '../../mobile-units/api/mobile-units.api';
import { partnersApi } from '../../partners/api/partners.api';
import { vehiclesApi } from '../../vehicles/api/vehicles.api';
import { FleetTelemetryCard } from '../components/FleetTelemetryCard';

/**
 * Dashboard operativo Bento Editorial:
 * - Limpio, funcional y sin saturación técnica.
 * - Alimentado 100% con datos reales del backend y filtrado por sucursal.
 */
export function HomePage() {
  const { user, branch: userBranch } = useAuth();
  const { branches, selectedBranch, selectedBranchId } = useBranch();

  const isGlobalAdmin = user?.role === 'ADMIN';
  const branchParam = isGlobalAdmin ? selectedBranchId : undefined;
  const focusedBranch = selectedBranch ?? userBranch;

  const { data: activeMobilesRes, isLoading: loadingMobiles } = useQuery({
    queryKey: ['dashboard', 'mobile-units', 'active', branchParam ?? 'all'],
    queryFn: () =>
      mobileUnitsApi.listMobileUnits({
        branchId: branchParam,
        isActive: true,
        limit: 100,
      }),
    staleTime: 45_000,
  });

  const { data: inactiveMobilesRes } = useQuery({
    queryKey: ['dashboard', 'mobile-units', 'inactive', branchParam ?? 'all'],
    queryFn: () =>
      mobileUnitsApi.listMobileUnits({
        branchId: branchParam,
        isActive: false,
        limit: 100,
      }),
    staleTime: 45_000,
  });

  const { data: driversRes, isLoading: loadingDrivers } = useQuery({
    queryKey: ['dashboard', 'drivers', branchParam ?? 'all'],
    queryFn: () => driversApi.listDrivers({ branchId: branchParam, limit: 100 }),
    staleTime: 45_000,
  });

  const { data: vehiclesRes, isLoading: loadingVehicles } = useQuery({
    queryKey: ['dashboard', 'vehicles', branchParam ?? 'all'],
    queryFn: () =>
      vehiclesApi.listVehicles({ branchId: branchParam, limit: 100 }),
    staleTime: 45_000,
  });

  const { data: partnersRes, isLoading: loadingPartners } = useQuery({
    queryKey: ['dashboard', 'partners', branchParam ?? 'all'],
    queryFn: () =>
      partnersApi.listPartners({ branchId: branchParam, limit: 100 }),
    staleTime: 45_000,
  });

  if (!user) return null;

  const mobileUnits = activeMobilesRes?.data ?? [];
  const inactiveMobileUnits = inactiveMobilesRes?.data ?? [];
  const drivers = driversRes?.data ?? [];
  const vehicles = vehiclesRes?.data ?? [];
  const partners = partnersRes?.data ?? [];

  const isLoadingAny =
    loadingMobiles || loadingDrivers || loadingVehicles || loadingPartners;

  // Métricas reales de Móviles
  const activeMobiles = mobileUnits.length;
  const totalMobiles = activeMobiles + inactiveMobileUnits.length;

  // Métricas reales de Conductores
  const totalDrivers = drivers.length;
  const approvedDrivers = drivers.filter(
    (d) => d.verificationStatus === 'APPROVED',
  ).length;
  const pendingDriversList = drivers.filter(
    (d) => d.verificationStatus === 'PENDING',
  );
  const rejectedDrivers = drivers.filter(
    (d) => d.verificationStatus === 'REJECTED',
  ).length;

  // Métricas reales de Vehículos
  const totalVehicles = vehicles.length;
  const availableVehicles = vehicles.filter(
    (v) => v.status === 'ACTIVE' && !v.isAssigned,
  ).length;
  const assignedVehicles = vehicles.filter((v) => v.isAssigned).length;
  const maintenanceVehicles = vehicles.filter(
    (v) => v.status === 'MAINTENANCE',
  ).length;
  const inactiveVehicles = vehicles.filter(
    (v) => v.status === 'INACTIVE',
  ).length;

  // Métricas reales de Socios
  const activePartnersList = partners.filter((p) => p.isActive);
  const activePartners = activePartnersList.length;
  const activeSocios = activePartnersList.filter(
    (p) => p.affiliateType === 'SOCIO',
  ).length;
  const activeTenants = activePartnersList.filter(
    (p) => p.affiliateType === 'INQUILINO',
  ).length;

  const scopeLabel = focusedBranch
    ? `${focusedBranch.name} (${focusedBranch.departmentCode})`
    : `${branches.length} ${branches.length === 1 ? 'sucursal' : 'sucursales'}`;

  return (
    <div className="flex flex-col gap-5 pb-8 sm:gap-6">
      {/* Cabecera limpia */}
      <section>
        <h1 className="text-[24px] font-bold tracking-[-0.03em] text-[var(--text-primary)] sm:text-[28px]">
          Resumen operativo
        </h1>
        <p className="mt-1 text-xs text-[var(--text-secondary)] sm:text-sm">
          Vista general de la flota ·{' '}
          <strong className="font-semibold text-[var(--text-primary)]">
            {scopeLabel}
          </strong>
        </p>
      </section>

      {/* Grid Bento Principal: Izquierda (KPIs + listas operativas) | Derecha (Anillo Obsidiana) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Columna izquierda */}
        <div className="flex min-w-0 flex-col gap-5 xl:col-span-8">
          {/* 4 KPIs limpios con etiquetas de la paleta oficial */}
          <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            <Link to="/mobile-units" className="group block">
              <div className="bento-card flex h-full flex-col justify-between rounded-[22px] p-4 transition-transform duration-150 group-hover:-translate-y-0.5 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center rounded-full bg-[#DBF168] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B0B0D]">
                    Móviles
                  </span>
                  <Radio className="h-4 w-4 text-[var(--text-tertiary)]" strokeWidth={1.85} />
                </div>
                <div className="mt-4">
                  <span className="tabular-nums block text-[28px] font-bold leading-none tracking-[-0.03em] text-[var(--text-primary)] sm:text-[32px]">
                    {loadingMobiles ? '—' : activeMobiles}
                  </span>
                  <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
                    Activos de {totalMobiles}
                  </p>
                </div>
              </div>
            </Link>

            <Link to="/drivers" className="group block">
              <div className="bento-card flex h-full flex-col justify-between rounded-[22px] p-4 transition-transform duration-150 group-hover:-translate-y-0.5 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center rounded-full bg-[#688AF1] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    Choferes
                  </span>
                  <Users className="h-4 w-4 text-[var(--text-tertiary)]" strokeWidth={1.85} />
                </div>
                <div className="mt-4">
                  <span className="tabular-nums block text-[28px] font-bold leading-none tracking-[-0.03em] text-[var(--text-primary)] sm:text-[32px]">
                    {loadingDrivers ? '—' : totalDrivers}
                  </span>
                  <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
                    {pendingDriversList.length > 0
                      ? `${pendingDriversList.length} por revisar`
                      : `${approvedDrivers} aprobados`}
                  </p>
                </div>
              </div>
            </Link>

            <Link to="/vehicles" className="group block">
              <div className="bento-card flex h-full flex-col justify-between rounded-[22px] p-4 transition-transform duration-150 group-hover:-translate-y-0.5 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center rounded-full bg-[#8FD9BF] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B0B0D]">
                    Vehículos
                  </span>
                  <CarFront className="h-4 w-4 text-[var(--text-tertiary)]" strokeWidth={1.85} />
                </div>
                <div className="mt-4">
                  <span className="tabular-nums block text-[28px] font-bold leading-none tracking-[-0.03em] text-[var(--text-primary)] sm:text-[32px]">
                    {loadingVehicles ? '—' : totalVehicles}
                  </span>
                  <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
                    {availableVehicles} disponibles
                  </p>
                </div>
              </div>
            </Link>

            <Link to="/partners" className="group block">
              <div className="bento-card flex h-full flex-col justify-between rounded-[22px] p-4 transition-transform duration-150 group-hover:-translate-y-0.5 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center rounded-full bg-[#8E86C6] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    Socios
                  </span>
                  <Handshake className="h-4 w-4 text-[var(--text-tertiary)]" strokeWidth={1.85} />
                </div>
                <div className="mt-4">
                  <span className="tabular-nums block text-[28px] font-bold leading-none tracking-[-0.03em] text-[var(--text-primary)] sm:text-[32px]">
                    {loadingPartners ? '—' : activePartners}
                  </span>
                  <p className="mt-1.5 truncate text-xs text-[var(--text-secondary)]">
                    {focusedBranch
                      ? formatTariffStrategy(focusedBranch.tariffStrategy)
                      : scopeLabel}
                  </p>
                </div>
              </div>
            </Link>
          </section>

          {/* Pendientes de verificación CI (tarjetas limpias estilo referencia) */}
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                  Pendientes de verificación
                </h2>
                <span className="tabular-nums inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-[#0B0B0D] px-2 text-xs font-bold text-white dark:bg-[#DBF168] dark:text-[#0B0B0D]">
                  {pendingDriversList.length}
                </span>
              </div>
              <Link
                to="/drivers"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
              >
                <span>Ver todos</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {loadingDrivers ? (
              <div className="bento-card flex items-center justify-center gap-2 rounded-[22px] py-8 text-xs text-[var(--text-secondary)]">
                <Loader2 className="h-4 w-4 animate-spin text-[#688AF1]" />
                Cargando conductores...
              </div>
            ) : pendingDriversList.length === 0 ? (
              <div className="bento-card flex items-center justify-between gap-4 rounded-[22px] px-5 py-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#8FD9BF]/25 text-[#15803d] dark:text-[#8FD9BF]">
                    <CheckCircle2 className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      Sin revisiones pendientes
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Todos los conductores de este alcance están revisados.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {pendingDriversList.slice(0, 4).map((driver) => {
                  const fullName = `${driver.firstName} ${driver.lastName}`.trim();
                  const ciLabel = formatDriverCi(
                    driver.ciNumber,
                    driver.ciComplement,
                    driver.ciIssuedDept,
                  );
                  return (
                    <div
                      key={driver.id}
                      className="bento-card flex items-center justify-between gap-3 rounded-[20px] p-4"
                    >
                      <div className="flex min-w-0 items-center gap-3">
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
                          <p className="truncate text-[13.5px] font-semibold text-[var(--text-primary)]">
                            {fullName}
                          </p>
                          <p className="tabular-nums truncate text-xs text-[var(--text-secondary)]">
                            CI {ciLabel}
                          </p>
                        </div>
                      </div>

                      <Link to={`/drivers/${driver.id}`}>
                        <Button
                          variant="secondary"
                          size="sm"
                          leftIcon={<ShieldCheck className="h-3.5 w-3.5" />}
                        >
                          Revisar
                        </Button>
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Móviles recientes */}
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                  Móviles recientes
                </h2>
                <span className="tabular-nums inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-[#0B0B0D] px-2 text-xs font-bold text-white dark:bg-[#DBF168] dark:text-[#0B0B0D]">
                  {activeMobiles}
                </span>
              </div>
              <Link
                to="/mobile-units"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
              >
                <span>Ver todos</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="bento-card overflow-hidden rounded-[24px] p-4 sm:p-5">
              {loadingMobiles ? (
                <div className="flex items-center justify-center gap-2 py-8 text-xs text-[var(--text-secondary)]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#688AF1]" />
                  Cargando móviles...
                </div>
              ) : mobileUnits.length === 0 ? (
                <div className="flex flex-col items-center gap-2.5 py-8 text-center">
                  <Clock className="h-7 w-7 text-[var(--text-tertiary)]" />
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    Aún no hay móviles registrados
                  </p>
                  <Link to="/mobile-units/new">
                    <Button variant="primary" size="sm">
                      Crear primer móvil
                    </Button>
                  </Link>
                </div>
              ) : (
                <>
                  {/* Vista móvil en tarjetas (sin scroll horizontal) */}
                  <div className="flex flex-col gap-2.5 sm:hidden">
                    {mobileUnits.slice(0, 5).map((unit) => (
                      <Link
                        key={unit.id}
                        to={`/mobile-units/${unit.id}`}
                        className="flex items-center justify-between gap-3 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-card-subtle)] p-3.5 transition-colors active:scale-[0.99]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="tabular-nums inline-flex h-9 min-w-[44px] shrink-0 items-center justify-center rounded-[11px] bg-[#DBF168] px-2 text-xs font-extrabold text-[#0B0B0D]">
                            #{unit.mobileNumber}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-[13.5px] font-semibold text-[var(--text-primary)]">
                              {unit.firstName} {unit.lastName}
                            </p>
                            <p className="tabular-nums truncate text-xs text-[var(--text-secondary)]">
                              {unit.plate} · {unit.groupCode}
                            </p>
                          </div>
                        </div>
                        <Eye className="h-4 w-4 shrink-0 text-[var(--text-tertiary)]" />
                      </Link>
                    ))}
                  </div>

                  {/* Vista escritorio/tablet en tabla aireada */}
                  <div className="hidden overflow-x-auto sm:block">
                    <table className="w-full border-collapse text-left text-[13.5px]">
                      <thead>
                        <tr className="border-b border-[var(--border-subtle)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                          <th className="py-2.5 pr-3">Móvil</th>
                          <th className="px-3 py-2.5">Conductor</th>
                          <th className="px-3 py-2.5">Placa</th>
                          <th className="px-3 py-2.5">Grupo</th>
                          <th className="py-2.5 pl-3 text-right">Ficha</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-row)]">
                        {mobileUnits.slice(0, 5).map((unit) => (
                          <tr
                            key={unit.id}
                            className="transition-colors hover:bg-[var(--bg-surface-muted)]/60"
                          >
                            <td className="py-3 pr-3">
                              <span className="tabular-nums inline-flex h-7 min-w-[40px] items-center justify-center rounded-[9px] bg-[#DBF168] px-2.5 text-xs font-extrabold text-[#0B0B0D]">
                                #{unit.mobileNumber}
                              </span>
                            </td>
                            <td className="px-3 py-3 font-semibold text-[var(--text-primary)]">
                              {unit.firstName} {unit.lastName}
                            </td>
                            <td className="tabular-nums px-3 py-3 font-medium text-[var(--text-secondary)]">
                              {unit.plate}
                            </td>
                            <td className="px-3 py-3">
                              <Badge variant="neutral" showDot={false}>
                                {unit.groupName} ({unit.groupCode})
                              </Badge>
                            </td>
                            <td className="py-3 pl-3 text-right">
                              <Link to={`/mobile-units/${unit.id}`}>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  leftIcon={<Eye className="h-3.5 w-3.5" />}
                                >
                                  Ver
                                </Button>
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </section>
        </div>

        {/* Columna derecha: Tarjeta Obsidiana de anillo */}
        <div className="flex flex-col gap-5 xl:col-span-4">
          <FleetTelemetryCard
            isLoading={isLoadingAny}
            totalVehicles={totalVehicles}
            assignedVehicles={assignedVehicles}
            availableVehicles={availableVehicles}
            maintenanceVehicles={maintenanceVehicles}
            inactiveVehicles={inactiveVehicles}
            totalDrivers={totalDrivers}
            approvedDrivers={approvedDrivers}
            pendingDrivers={pendingDriversList.length}
            rejectedDrivers={rejectedDrivers}
            totalMobiles={totalMobiles}
            activeMobiles={activeMobiles}
            activeSocios={activeSocios}
            activeTenants={activeTenants}
          />
        </div>
      </div>
    </div>
  );
}
