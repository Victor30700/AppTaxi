import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  CarFront,
  Eye,
  Handshake,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Radio,
  Search,
  UserCheck,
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
  Select,
} from '../../../components/ui';
import { useAuth } from '../../../context/AuthContext';
import { useBranch } from '../../../context/BranchContext';
import { useDebounce } from '../../../hooks/useDebounce';
import { cn } from '../../../lib/cn';
import { formatPartnerAffiliateType } from '../../../lib/formatters';
import { mobileUnitsApi } from '../api/mobile-units.api';
import { MobileCatalogsModal } from '../components/MobileCatalogsModal';

const ACTIVE_TABS: Array<{ value: 'ALL' | 'ACTIVE' | 'INACTIVE'; label: string }> =
  [
    { value: 'ALL', label: 'Todos' },
    { value: 'ACTIVE', label: 'Activos' },
    { value: 'INACTIVE', label: 'Inactivos' },
  ];

export function MobileUnitsListPage() {
  const { user } = useAuth();
  const { branches, selectedBranch, selectedBranchId } = useBranch();
  const isGlobalAdmin = user?.role === 'ADMIN';

  const [activeFilter, setActiveFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>(
    'ALL',
  );
  const [groupFilter, setGroupFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 300);
  const [catalogsOpen, setCatalogsOpen] = useState(false);

  const effectiveBranchParam = isGlobalAdmin ? selectedBranchId : undefined;
  const isActiveParam =
    activeFilter === 'ALL' ? null : activeFilter === 'ACTIVE';

  const { data: groups = [] } = useQuery({
    queryKey: ['mobile-groups'],
    queryFn: () => mobileUnitsApi.listGroups(),
    staleTime: 1000 * 60 * 5,
  });

  const { data: types = [] } = useQuery({
    queryKey: ['mobile-types'],
    queryFn: () => mobileUnitsApi.listTypes(),
    staleTime: 1000 * 60 * 5,
  });

  const {
    data: mobileUnits = [],
    isLoading,
    isFetching,
  } = useQuery({
    queryKey: [
      'mobile-units',
      {
        branchId: effectiveBranchParam ?? 'all',
        groupId: groupFilter || 'all',
        mobileTypeId: typeFilter || 'all',
        isActive: activeFilter,
        search: debouncedSearch,
      },
    ],
    queryFn: () =>
      mobileUnitsApi.listMobileUnits({
        branchId: effectiveBranchParam,
        groupId: groupFilter || null,
        mobileTypeId: typeFilter || null,
        isActive: isActiveParam,
        search: debouncedSearch,
      }),
    staleTime: 60_000,
  });

  const activeCount = mobileUnits.filter((m) => m.isActive).length;
  const driverOwnerCount = mobileUnits.filter(
    (m) => m.owner.driverIsOwner,
  ).length;
  const partnerOwnerCount = mobileUnits.filter(
    (m) => !m.owner.driverIsOwner,
  ).length;

  const branchNameById = new Map(
    branches.map((b) => [b.id, `${b.departmentCode} · ${b.name}`]),
  );

  const scopeLabel = selectedBranch
    ? `${selectedBranch.name} (${selectedBranch.departmentCode})`
    : 'Todas las sucursales';

  return (
    <div className="flex flex-col gap-6 pb-8">
      {/* Encabezado */}
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold tracking-[-0.025em] text-[var(--text-primary)]">
            Móviles
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Emparejamiento operativo Conductor + Vehículo + Propietario · Alcance:{' '}
            <strong className="font-semibold text-[var(--text-primary)]">
              {scopeLabel}
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="secondary"
            leftIcon={<Layers className="h-4 w-4" strokeWidth={1.85} />}
            onClick={() => setCatalogsOpen(true)}
          >
            Grupos y tipos
          </Button>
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

      {/* KPIs reales */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-[13px] font-medium text-[var(--text-secondary)]">
              Móviles listados
            </p>
            <p className="tabular-nums mt-2 text-[30px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              {mobileUnits.length}
            </p>
          </CardContent>
        </Card>

        <Card variant="warm">
          <CardContent className="p-5">
            <p className="text-[13px] font-medium text-[var(--text-secondary)]">
              Móviles activos
            </p>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="tabular-nums text-[30px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                {activeCount}
              </span>
              <Badge variant="success">En servicio</Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-[13px] font-medium text-[var(--text-secondary)]">
              Conductor es propietario
            </p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="tabular-nums text-[30px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                {driverOwnerCount}
              </span>
              <UserCheck className="h-4 w-4 text-[var(--status-success-dot)]" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-[13px] font-medium text-[var(--text-secondary)]">
              Propietario es socio
            </p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="tabular-nums text-[30px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                {partnerOwnerCount}
              </span>
              <Handshake className="h-4 w-4 text-[var(--brand-yellow)]" />
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Filtros + Tabla */}
      <Card>
        <CardHeader className="gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Listado de unidades móviles</CardTitle>
              <CardDescription>
                Filtra por estado, grupo, tipo de móvil o busca por número de móvil, placa, nombre o CI.
              </CardDescription>
            </div>
            {isFetching && !isLoading && (
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--brand-yellow)]" />
                Actualizando...
              </span>
            )}
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {ACTIVE_TABS.map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setActiveFilter(tab.value)}
                  className={cn(
                    'rounded-[10px] px-3.5 py-2 text-xs font-semibold transition-all active:scale-[0.97] cursor-pointer',
                    activeFilter === tab.value
                      ? 'bg-[var(--brand-yellow)] text-[var(--brand-yellow-ink)] shadow-[var(--brand-yellow-glow)]'
                      : 'glass-pill text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <Select
                aria-label="Filtrar por grupo"
                placeholder="Todos los grupos"
                value={groupFilter}
                onChange={(e) => setGroupFilter(e.target.value)}
                options={groups.map((g) => ({ value: g.id, label: g.name }))}
              />

              <Select
                aria-label="Filtrar por tipo de móvil"
                placeholder="Todos los tipos"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                options={types.map((t) => ({ value: t.id, label: t.name }))}
              />

              <div className="relative flex items-center">
                <Search
                  className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--text-tertiary)]"
                  strokeWidth={1.75}
                />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Nro. móvil, placa, nombre o CI..."
                  aria-label="Buscar móviles"
                  className="glass-pill h-[44px] w-full rounded-[12px] pl-10 pr-4 text-[13.5px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:border-[var(--brand-yellow)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]"
                />
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-4">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2.5 py-14 text-sm text-[var(--text-secondary)]">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-yellow)]" />
              <span>Cargando móviles...</span>
            </div>
          ) : mobileUnits.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-14 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-tertiary)]">
                <Radio className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  No se encontraron móviles
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Ajusta los filtros o empareja un conductor y vehículo en un nuevo móvil.
                </p>
              </div>
              <Link to="/mobile-units/new">
                <Button variant="primary" size="sm">
                  Crear móvil
                </Button>
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-[11.5px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                    <th className="py-3 pr-4">Móvil</th>
                    <th className="px-4 py-3">Conductor</th>
                    <th className="px-4 py-3">Vehículo</th>
                    <th className="px-4 py-3">Grupo / Tipo</th>
                    <th className="px-4 py-3">Propietario</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="py-3 pl-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-row)] text-[13.5px]">
                  {mobileUnits.map((unit) => (
                    <tr
                      key={unit.id}
                      className="group transition-colors hover:bg-[var(--bg-surface-muted)]/70"
                    >
                      <td className="py-3.5 pr-4">
                        <Link
                          to={`/mobile-units/${unit.id}`}
                          className="inline-flex flex-col gap-1"
                        >
                          <span className="tabular-nums inline-flex h-9 min-w-[52px] items-center justify-center rounded-[10px] bg-[var(--brand-yellow)] px-2.5 text-sm font-extrabold text-[#111311] shadow-[var(--brand-yellow-glow)]">
                            #{unit.mobileNumber}
                          </span>
                          {isGlobalAdmin && !selectedBranchId && (
                            <span className="text-[11px] text-[var(--text-tertiary)]">
                              {branchNameById.get(unit.branchId) ?? ''}
                            </span>
                          )}
                        </Link>
                      </td>

                      <td className="px-4 py-3.5">
                        <Link
                          to={`/drivers/${unit.driver.id}`}
                          className="block hover:text-[var(--brand-yellow)] transition-colors"
                        >
                          <p className="font-semibold text-[var(--text-primary)]">
                            {unit.driver.fullName}
                          </p>
                          <p className="tabular-nums text-xs text-[var(--text-secondary)]">
                            {unit.driver.ciFormatted} · {unit.driver.phone}
                          </p>
                        </Link>
                      </td>

                      <td className="px-4 py-3.5">
                        <Link
                          to={`/vehicles/${unit.vehicle.id}`}
                          className="flex items-center gap-2.5"
                        >
                          <div className="flex h-10 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-tertiary)]">
                            {unit.vehicle.photoUrl ? (
                              <img
                                src={unit.vehicle.photoUrl}
                                alt={unit.vehicle.plate}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <CarFront className="h-4 w-4" />
                            )}
                          </div>
                          <div>
                            <p className="tabular-nums font-bold text-[var(--text-primary)]">
                              {unit.vehicle.plate}
                            </p>
                            <p className="text-xs text-[var(--text-secondary)]">
                              {unit.vehicle.brandName} {unit.vehicle.modelName} ({unit.vehicle.year})
                            </p>
                          </div>
                        </Link>
                      </td>

                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[var(--text-primary)]">
                          {unit.group.name}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {unit.mobileType.name}
                        </p>
                      </td>

                      <td className="px-4 py-3.5">
                        <p className="font-medium text-[var(--text-primary)]">
                          {unit.owner.fullName}
                        </p>
                        <div className="mt-1 flex items-center gap-1.5">
                          <Badge
                            variant={
                              unit.owner.driverIsOwner ? 'success' : 'warning'
                            }
                            showDot={false}
                          >
                            {unit.owner.driverIsOwner ? 'Conductor' : 'Socio'}
                          </Badge>
                          <span className="text-[11px] text-[var(--text-tertiary)]">
                            {formatPartnerAffiliateType(
                              unit.owner.affiliateType,
                            )}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <Badge variant={unit.isActive ? 'success' : 'neutral'}>
                          {unit.isActive ? 'Activo' : 'Inactivo'}
                        </Badge>
                      </td>

                      <td className="py-3.5 pl-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Link to={`/mobile-units/${unit.id}`}>
                            <Button
                              variant="secondary"
                              size="sm"
                              leftIcon={<Eye className="h-3.5 w-3.5" />}
                            >
                              Ficha
                            </Button>
                          </Link>
                          <Link to={`/mobile-units/${unit.id}/edit`}>
                            <Button
                              variant="ghost"
                              size="sm"
                              leftIcon={<Pencil className="h-3.5 w-3.5" />}
                            >
                              Editar
                            </Button>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <MobileCatalogsModal
        open={catalogsOpen}
        onClose={() => setCatalogsOpen(false)}
      />
    </div>
  );
}
