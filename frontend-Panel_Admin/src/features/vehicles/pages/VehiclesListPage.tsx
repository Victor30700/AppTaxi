import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Camera,
  CarFront,
  CheckCircle2,
  Eye,
  Loader2,
  Pencil,
  Plus,
  Search,
  Tag,
  Wrench,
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
  Select,
} from '../../../components/ui';
import { useAuth } from '../../../context/AuthContext';
import { useBranch } from '../../../context/BranchContext';
import { useCursorPagination } from '../../../hooks/useCursorPagination';
import { useDebounce } from '../../../hooks/useDebounce';
import { cn } from '../../../lib/cn';
import { formatVehicleStatus } from '../../../lib/formatters';
import type { VehicleStatus } from '../../../types/vehicle.types';
import { vehiclesApi } from '../api/vehicles.api';
import { VehicleCatalogModal } from '../components/VehicleCatalogModal';

const STATUS_TABS: Array<{ value: VehicleStatus | 'ALL'; label: string }> = [
  { value: 'ALL', label: 'Todos' },
  { value: 'ACTIVE', label: 'Activos' },
  { value: 'MAINTENANCE', label: 'Mantenimiento' },
  { value: 'INACTIVE', label: 'Inactivos' },
];

export function VehiclesListPage() {
  const { user } = useAuth();
  const { selectedBranch, selectedBranchId } = useBranch();
  const isGlobalAdmin = user?.role === 'ADMIN';

  const [statusFilter, setStatusFilter] = useState<VehicleStatus | 'ALL'>('ALL');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [brandFilter, setBrandFilter] = useState<string>('');
  const [modelFilter, setModelFilter] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 300);
  const [catalogOpen, setCatalogOpen] = useState(false);

  const effectiveBranchParam = isGlobalAdmin ? selectedBranchId : undefined;
  const filterKey = JSON.stringify({
    branchId: effectiveBranchParam ?? 'all',
    onlyAvailable,
    status: onlyAvailable ? 'IGNORED' : statusFilter,
    brandId: brandFilter || 'all',
    modelId: modelFilter || 'all',
    search: debouncedSearch,
  });

  const { cursor, limit, pageNumber, goToNext, goToPrev, changeLimit } =
    useCursorPagination(filterKey, 25);

  const { data: brands = [] } = useQuery({
    queryKey: ['vehicle-brands'],
    queryFn: () => vehiclesApi.listBrands(),
    staleTime: 1000 * 60 * 5,
  });

  const { data: models = [] } = useQuery({
    queryKey: ['vehicle-models', brandFilter],
    queryFn: () => vehiclesApi.listModels(brandFilter),
    enabled: Boolean(brandFilter),
    staleTime: 1000 * 60 * 5,
  });

  const { data: response, isLoading, isFetching } = useQuery({
    queryKey: [
      'vehicles',
      {
        branchId: effectiveBranchParam ?? 'all',
        onlyAvailable,
        status: onlyAvailable ? 'IGNORED' : statusFilter,
        brandId: brandFilter || 'all',
        modelId: modelFilter || 'all',
        search: debouncedSearch,
        cursor: cursor ?? 'first',
        limit,
      },
    ],
    queryFn: () =>
      vehiclesApi.listVehicles({
        branchId: effectiveBranchParam,
        onlyAvailable,
        status: !onlyAvailable && statusFilter !== 'ALL' ? statusFilter : null,
        brandId: brandFilter || null,
        modelId: modelFilter || null,
        search: debouncedSearch,
        cursor,
        limit,
      }),
    staleTime: 60_000,
  });

  const vehicles = response?.data ?? [];
  const pagination = response?.pagination;

  const availableCount = vehicles.filter(
    (v) => v.status === 'ACTIVE' && !v.isAssigned,
  ).length;
  const assignedCount = vehicles.filter((v) => v.isAssigned).length;
  const maintenanceCount = vehicles.filter(
    (v) => v.status === 'MAINTENANCE',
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
            Vehículos
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Inventario físico y fotos por ángulo · Alcance:{' '}
            <strong className="font-semibold text-[var(--text-primary)]">
              {scopeLabel}
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="secondary"
            leftIcon={<Tag className="h-4 w-4" strokeWidth={1.85} />}
            onClick={() => setCatalogOpen(true)}
          >
            Marcas y modelos
          </Button>
          <Link to="/vehicles/new">
            <Button
              variant="primary"
              leftIcon={<Plus className="h-4 w-4" strokeWidth={2.1} />}
            >
              Nuevo vehículo
            </Button>
          </Link>
        </div>
      </section>

      {/* KPIs reales de la vista */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-[13px] font-medium text-[var(--text-secondary)]">
              Vehículos listados
            </p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="tabular-nums text-[30px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                {vehicles.length}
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
              Disponibles (sin móvil)
            </p>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="tabular-nums text-[30px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                {availableCount}
              </span>
              <Badge variant="success">
                <CheckCircle2 className="h-3 w-3" /> Libres
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-[13px] font-medium text-[var(--text-secondary)]">
              Asignados a móvil
            </p>
            <p className="tabular-nums mt-2 text-[30px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              {assignedCount}
            </p>
          </CardContent>
        </Card>

        <Card variant={maintenanceCount > 0 ? 'warm' : 'glass'}>
          <CardContent className="p-5">
            <p className="text-[13px] font-medium text-[var(--text-secondary)]">
              En mantenimiento
            </p>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="tabular-nums text-[30px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                {maintenanceCount}
              </span>
              <Badge variant="warning">
                <Wrench className="h-3 w-3" /> Taller
              </Badge>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Filtros + Tabla */}
      <Card>
        <CardHeader className="gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Flota de vehículos</CardTitle>
              <CardDescription>
                Filtra por disponibilidad, estado, marca/modelo o busca por placa.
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
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                className={cn(
                  'flex flex-wrap items-center gap-1.5 transition-opacity',
                  onlyAvailable && 'pointer-events-none opacity-45',
                )}
              >
                {STATUS_TABS.map((tab) => (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => setStatusFilter(tab.value)}
                    className={cn(
                      'rounded-[10px] px-3.5 py-2 text-xs font-semibold transition-all active:scale-[0.97] cursor-pointer',
                      statusFilter === tab.value
                        ? 'bg-[var(--brand-yellow)] text-[var(--brand-yellow-ink)] shadow-[var(--brand-yellow-glow)]'
                        : 'glass-pill text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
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
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Solo disponibles (sin móvil)</span>
              </button>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <Select
                aria-label="Filtrar por marca"
                placeholder="Todas las marcas"
                value={brandFilter}
                onChange={(e) => {
                  setBrandFilter(e.target.value);
                  setModelFilter('');
                }}
                options={brands.map((b) => ({ value: b.id, label: b.name }))}
              />

              <Select
                aria-label="Filtrar por modelo"
                placeholder={
                  brandFilter
                    ? 'Todos los modelos'
                    : 'Selecciona una marca primero'
                }
                disabled={!brandFilter}
                value={modelFilter}
                onChange={(e) => setModelFilter(e.target.value)}
                options={models.map((m) => ({ value: m.id, label: m.name }))}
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
                  placeholder="Buscar por placa (ej. 2458)..."
                  aria-label="Buscar vehículos por placa"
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
              <span>Cargando vehículos...</span>
            </div>
          ) : vehicles.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-14 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-tertiary)]">
                <CarFront className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  No se encontraron vehículos
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Ajusta los filtros o registra un nuevo vehículo para tu flota.
                </p>
              </div>
              <Link to="/vehicles/new">
                <Button variant="primary" size="sm">
                  Registrar vehículo
                </Button>
              </Link>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-[11.5px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                      <th className="py-3 pr-4">Vehículo / Placa</th>
                      <th className="px-4 py-3">Marca y Modelo</th>
                      <th className="px-4 py-3">Año / Color</th>
                      <th className="px-4 py-3">Portada</th>
                      <th className="px-4 py-3">Estado</th>
                      <th className="px-4 py-3">Asignación</th>
                      <th className="py-3 pl-4 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-row)] text-[13.5px]">
                    {vehicles.map((vehicle) => {
                      const statusVariant =
                        vehicle.status === 'ACTIVE'
                          ? 'success'
                          : vehicle.status === 'MAINTENANCE'
                            ? 'warning'
                            : 'neutral';

                      return (
                        <tr
                          key={vehicle.id}
                          className="group transition-colors hover:bg-[var(--bg-surface-muted)]/70"
                        >
                          <td className="py-3.5 pr-4">
                            <Link
                              to={`/vehicles/${vehicle.id}`}
                              className="flex items-center gap-3"
                            >
                              <div className="flex h-11 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-tertiary)]">
                                {vehicle.photoUrl ? (
                                  <img
                                    src={vehicle.photoUrl}
                                    alt={`Placa ${vehicle.plate}`}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <CarFront className="h-5 w-5" />
                                )}
                              </div>
                              <p className="tabular-nums font-bold tracking-wide text-[var(--text-primary)] group-hover:text-[var(--brand-yellow)] transition-colors">
                                {vehicle.plate}
                              </p>
                            </Link>
                          </td>

                          <td className="px-4 py-3.5">
                            <p className="font-semibold text-[var(--text-primary)]">
                              {vehicle.brandName}
                            </p>
                            <p className="text-xs text-[var(--text-secondary)]">
                              {vehicle.modelName}
                            </p>
                          </td>

                          <td className="px-4 py-3.5">
                            <p className="tabular-nums font-semibold text-[var(--text-primary)]">
                              {vehicle.year}
                            </p>
                            <p className="text-xs text-[var(--text-secondary)]">
                              {vehicle.color}
                            </p>
                          </td>

                          <td className="px-4 py-3.5">
                            <Badge
                              variant={vehicle.photoUrl ? 'success' : 'neutral'}
                              showDot={false}
                            >
                              <Camera className="h-3 w-3" />
                              {vehicle.photoUrl ? 'Con portada' : 'Sin foto'}
                            </Badge>
                          </td>

                          <td className="px-4 py-3.5">
                            <Badge variant={statusVariant}>
                              {formatVehicleStatus(vehicle.status)}
                            </Badge>
                          </td>

                          <td className="px-4 py-3.5">
                            <Badge
                              variant={vehicle.isAssigned ? 'brand' : 'success'}
                              showDot={!vehicle.isAssigned}
                            >
                              {vehicle.isAssigned ? 'Asignado' : 'Disponible'}
                            </Badge>
                          </td>

                          <td className="py-3.5 pl-4 text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <Link to={`/vehicles/${vehicle.id}`}>
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  leftIcon={<Eye className="h-3.5 w-3.5" />}
                                >
                                  Fotos
                                </Button>
                              </Link>
                              <Link to={`/vehicles/${vehicle.id}/edit`}>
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
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <CursorPaginationBar
                itemCount={vehicles.length}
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

      <VehicleCatalogModal
        open={catalogOpen}
        onClose={() => setCatalogOpen(false)}
        initialBrandId={brandFilter || null}
      />
    </div>
  );
}
