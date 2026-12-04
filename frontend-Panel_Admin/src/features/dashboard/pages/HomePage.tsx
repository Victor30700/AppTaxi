import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Building2,
  CarFront,
  CheckCircle2,
  Clock,
  Database,
  Eye,
  Handshake,
  Loader2,
  Plus,
  Radio,
  ShieldCheck,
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
} from '../../../components/ui';
import { useAuth } from '../../../context/AuthContext';
import { useBranch } from '../../../context/BranchContext';
import {
  formatDateTimeBo,
  formatDriverCi,
  formatTariffStrategy,
  getInitials,
} from '../../../lib/formatters';
import { useHealthQuery } from '../../auth/hooks/useHealthQuery';
import { driversApi } from '../../drivers/api/drivers.api';
import { mobileUnitsApi } from '../../mobile-units/api/mobile-units.api';
import { partnersApi } from '../../partners/api/partners.api';
import { vehiclesApi } from '../../vehicles/api/vehicles.api';
import { FleetTelemetryCard } from '../components/FleetTelemetryCard';

function percentOf(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 100);
}

/**
 * Dashboard Operativo en vivo inspirado en image1OScuro.png e image2Claro.png.
 * 100% alimentado por datos reales del backend y filtrado por la sucursal del Topbar.
 */
export function HomePage() {
  const { user, branch: userBranch } = useAuth();
  const { branches, selectedBranch, selectedBranchId } = useBranch();
  const { data: health, isLoading: healthLoading } = useHealthQuery();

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

  // Socios
  const activePartnersList = partners.filter((p) => p.isActive);
  const activePartners = activePartnersList.length;
  const activeSocios = activePartnersList.filter(
    (p) => p.affiliateType === 'SOCIO',
  ).length;
  const activeTenants = activePartnersList.filter(
    (p) => p.affiliateType === 'INQUILINO',
  ).length;

  const vehicleOccupancyPct = percentOf(assignedVehicles, totalVehicles);
  const dbConnected = Boolean(health?.database.connected);

  const scopeLabel = focusedBranch
    ? `${focusedBranch.name} (${focusedBranch.departmentCode})`
    : `Todas las sucursales (${branches.length})`;

  return (
    <div className="flex flex-col gap-6 pb-8">
      {/* Encabezado */}
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold tracking-[-0.025em] text-[var(--text-primary)]">
            Resumen de Operaciones
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            El pulso de tu operación, en un solo lugar ·{' '}
            <strong className="font-semibold text-[var(--text-primary)]">
              {scopeLabel}
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/drivers/new">
            <Button
              variant="secondary"
              leftIcon={<Users className="h-4 w-4" strokeWidth={1.85} />}
            >
              Nuevo conductor
            </Button>
          </Link>
          <Link to="/mobile-units/new">
            <Button
              variant="primary"
              leftIcon={<Plus className="h-4 w-4" strokeWidth={2.1} />}
            >
              Nuevo móvil
            </Button>
          </Link>
        </div>
      </section>

      {/* Fila de 4 KPIs reales sobre Apple Frosted Glass */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link to="/mobile-units" className="group block">
          <Card className="h-full transition-transform duration-150 group-hover:-translate-y-0.5">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-[13px] font-medium text-[var(--text-secondary)]">
                  Móviles activos
                </p>
                <Radio className="h-4 w-4 text-[var(--brand-yellow)]" />
              </div>
              <div className="mt-2.5 flex items-baseline gap-2.5">
                <span className="tabular-nums text-[30px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                  {loadingMobiles ? '—' : activeMobiles}
                </span>
                <Badge variant={activeMobiles > 0 ? 'success' : 'neutral'}>
                  de {totalMobiles}
                </Badge>
              </div>
              <p className="mt-2 text-xs text-[var(--text-tertiary)]">
                Unidades emparejadas en operación
              </p>
            </CardContent>
          </Card>
        </Link>

        <Link to="/drivers" className="group block">
          <Card className="h-full transition-transform duration-150 group-hover:-translate-y-0.5">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-[13px] font-medium text-[var(--text-secondary)]">
                  Conductores
                </p>
                <Users className="h-4 w-4 text-[var(--status-success-dot)]" />
              </div>
              <div className="mt-2.5 flex items-baseline gap-2.5">
                <span className="tabular-nums text-[30px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                  {loadingDrivers ? '—' : totalDrivers}
                </span>
                {pendingDriversList.length > 0 ? (
                  <Badge variant="warning">
                    {pendingDriversList.length} por revisar
                  </Badge>
                ) : (
                  <Badge variant="success">Al día</Badge>
                )}
              </div>
              <p className="mt-2 text-xs text-[var(--text-tertiary)]">
                {approvedDrivers} aprobados · {rejectedDrivers} rechazados
              </p>
            </CardContent>
          </Card>
        </Link>

        <Link to="/vehicles" className="group block">
          <Card className="h-full transition-transform duration-150 group-hover:-translate-y-0.5">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-[13px] font-medium text-[var(--text-secondary)]">
                  Vehículos registrados
                </p>
                <CarFront className="h-4 w-4 text-[var(--brand-yellow)]" />
              </div>
              <div className="mt-2.5 flex items-baseline gap-2">
                <span className="tabular-nums text-[30px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                  {loadingVehicles ? '—' : totalVehicles}
                </span>
                <span className="text-xs text-[var(--text-secondary)]">
                  {availableVehicles} libres
                </span>
              </div>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--status-neutral-bg)]">
                <div
                  style={{ width: `${vehicleOccupancyPct}%` }}
                  className="h-full rounded-full bg-gradient-to-r from-[#f5c518] to-[#22c55e] transition-all duration-500"
                />
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link to="/partners" className="group block">
          <Card
            variant="warm"
            className="h-full transition-transform duration-150 group-hover:-translate-y-0.5"
          >
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-[13px] font-medium text-[var(--text-secondary)]">
                  Socios y Sucursales
                </p>
                <Handshake className="h-4 w-4 text-[var(--brand-yellow)]" />
              </div>
              <div className="mt-2.5 flex items-baseline gap-2">
                <span className="tabular-nums text-[30px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                  {loadingPartners ? '—' : activePartners}
                </span>
                <span className="text-xs text-[var(--text-secondary)]">
                  socios activos
                </span>
              </div>
              <p className="mt-2 text-xs font-medium text-[var(--text-secondary)]">
                {focusedBranch
                  ? formatTariffStrategy(focusedBranch.tariffStrategy)
                  : `${branches.length} sucursales operativas`}
              </p>
            </CardContent>
          </Card>
        </Link>
      </section>

      {/* Bloque central: Telemetría Radial Premium + Estado del Sistema */}
      <section className="grid gap-5 lg:grid-cols-12">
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

        {/* Columna derecha: Salud del servidor + accesos directos */}
        <Card className="flex flex-col justify-between lg:col-span-5">
          <div>
            <CardHeader className="flex-row items-start justify-between gap-2">
              <div>
                <CardTitle>Infraestructura y accesos</CardTitle>
                <CardDescription>
                  Conexión en vivo con PostgreSQL/PostGIS y módulos clave.
                </CardDescription>
              </div>
              <Badge
                variant={
                  healthLoading
                    ? 'warning'
                    : dbConnected
                      ? 'success'
                      : 'danger'
                }
              >
                {healthLoading
                  ? 'Consultando'
                  : dbConnected
                    ? 'Operativo'
                    : 'Degradado'}
              </Badge>
            </CardHeader>

            <CardContent className="flex flex-col gap-3 pt-4 text-sm">
              <div className="flex items-center justify-between border-b border-[var(--border-row)] pb-2.5">
                <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                  <Database className="h-3.5 w-3.5" /> Schema BD
                </span>
                <span className="font-semibold text-[var(--text-primary)]">
                  {health?.database.schema ?? 'taxiapp'}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-[var(--border-row)] pb-2.5">
                <span className="text-[var(--text-secondary)]">PostGIS</span>
                <span className="tabular-nums text-xs font-medium text-[var(--text-primary)]">
                  {health?.database.postgisVersion
                    ? health.database.postgisVersion.split(' ')[0]
                    : 'No reportado'}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-[var(--border-row)] pb-2.5">
                <span className="text-[var(--text-secondary)]">Último ingreso</span>
                <span className="tabular-nums text-xs font-medium text-[var(--text-primary)]">
                  {formatDateTimeBo(user.lastLoginAt)}
                </span>
              </div>

              <div className="mt-1 grid grid-cols-2 gap-2">
                <Link to="/branches">
                  <Button
                    variant="secondary"
                    size="sm"
                    className="w-full justify-between"
                    rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5" /> Sucursales
                    </span>
                  </Button>
                </Link>
                <Link to="/vehicles">
                  <Button
                    variant="secondary"
                    size="sm"
                    className="w-full justify-between"
                    rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <CarFront className="h-3.5 w-3.5" /> Vehículos
                    </span>
                  </Button>
                </Link>
                <Link to="/partners">
                  <Button
                    variant="secondary"
                    size="sm"
                    className="w-full justify-between"
                    rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Handshake className="h-3.5 w-3.5" /> Socios
                    </span>
                  </Button>
                </Link>
                <Link to="/mobile-units">
                  <Button
                    variant="secondary"
                    size="sm"
                    className="w-full justify-between"
                    rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Radio className="h-3.5 w-3.5" /> Móviles
                    </span>
                  </Button>
                </Link>
              </div>
            </CardContent>
          </div>

          <div className="border-t border-[var(--border-subtle)] px-6 py-3.5 text-[11.5px] text-[var(--text-tertiary)]">
            Las gráficas de viajes e ingresos diarios se conectarán cuando el backend habilite el módulo de viajes.
          </div>
        </Card>
      </section>

      {/* Bloque inferior: Pendientes de verificación + Últimos móviles */}
      <section className="grid gap-5 lg:grid-cols-12">
        {/* Cola de verificación CI */}
        <Card className="lg:col-span-5">
          <CardHeader className="flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Pendientes de verificación CI</CardTitle>
              <CardDescription>
                Conductores esperando aprobación documental.
              </CardDescription>
            </div>
            <Link
              to="/drivers"
              className="text-xs font-semibold text-[var(--brand-yellow)] hover:underline"
            >
              Ver todos
            </Link>
          </CardHeader>
          <CardContent className="pt-4">
            {loadingDrivers ? (
              <div className="flex items-center justify-center gap-2 py-8 text-xs text-[var(--text-secondary)]">
                <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-yellow)]" />
                Cargando cola...
              </div>
            ) : pendingDriversList.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-8 text-center">
                <CheckCircle2 className="h-7 w-7 text-[var(--status-success-dot)]" />
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  Sin revisiones pendientes
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Todos los conductores registrados en este alcance fueron revisados.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {pendingDriversList.slice(0, 5).map((driver) => {
                  const fullName = `${driver.firstName} ${driver.lastName}`.trim();
                  const ciLabel = formatDriverCi(
                    driver.ciNumber,
                    driver.ciComplement,
                    driver.ciIssuedDept,
                  );

                  return (
                    <div
                      key={driver.id}
                      className="flex items-center justify-between gap-3 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-amber-300 to-amber-500 text-xs font-bold text-[#111311]">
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
                          <p className="truncate text-[13px] font-semibold text-[var(--text-primary)]">
                            {fullName}
                          </p>
                          <p className="tabular-nums truncate text-[11.5px] text-[var(--text-secondary)]">
                            CI {ciLabel} · Verificación pendiente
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
          </CardContent>
        </Card>

        {/* Últimos móviles registrados */}
        <Card className="lg:col-span-7">
          <CardHeader className="flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Móviles recientes</CardTitle>
              <CardDescription>
                Últimas unidades operativas registradas en el alcance activo.
              </CardDescription>
            </div>
            <Link
              to="/mobile-units"
              className="text-xs font-semibold text-[var(--brand-yellow)] hover:underline"
            >
              Ver todos →
            </Link>
          </CardHeader>
          <CardContent className="pt-4">
            {loadingMobiles ? (
              <div className="flex items-center justify-center gap-2 py-8 text-xs text-[var(--text-secondary)]">
                <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-yellow)]" />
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
              <div className="overflow-x-auto">
                <table className="w-full min-w-[460px] border-collapse text-left text-[13px]">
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
                        className="transition-colors hover:bg-[var(--bg-surface-muted)]/70"
                      >
                        <td className="py-3 pr-3">
                          <span className="tabular-nums inline-flex h-7 min-w-[38px] items-center justify-center rounded-[8px] bg-[var(--brand-yellow)] px-2 text-xs font-extrabold text-[#111311]">
                            #{unit.mobileNumber}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <p className="font-semibold text-[var(--text-primary)]">
                            {unit.firstName} {unit.lastName}
                          </p>
                        </td>
                        <td className="px-3 py-3">
                          <p className="tabular-nums font-semibold text-[var(--text-primary)]">
                            {unit.plate}
                          </p>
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
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
