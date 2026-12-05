import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  CarFront,
  Eye,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Radio,
  Search,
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
  DropdownSelect,
} from '../../../components/ui';
import { useAuth } from '../../../context/AuthContext';
import { useBranch } from '../../../context/BranchContext';
import { useCursorPagination } from '../../../hooks/useCursorPagination';
import { useDebounce } from '../../../hooks/useDebounce';
import { cn } from '../../../lib/cn';
import { mobileUnitsApi } from '../api/mobile-units.api';

const ACTIVE_TABS: Array<{ value: 'ALL' | 'ACTIVE' | 'INACTIVE'; label: string }> =
  [
    { value: 'ALL', label: 'Todos' },
    { value: 'ACTIVE', label: 'Activos' },
    { value: 'INACTIVE', label: 'Inactivos' },
  ];

export function MobileUnitsListPage() {
  const { user } = useAuth();
  const { selectedBranch, selectedBranchId } = useBranch();
  const isGlobalAdmin = user?.role === 'ADMIN';

  const [activeFilter, setActiveFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>(
    'ALL',
  );
  const [groupFilter, setGroupFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 300);

  const effectiveBranchParam = isGlobalAdmin ? selectedBranchId : undefined;
  const isActiveParam =
    activeFilter === 'ALL' ? null : activeFilter === 'ACTIVE';

  const filterKey = JSON.stringify({
    branchId: effectiveBranchParam ?? 'all',
    groupId: groupFilter || 'all',
    mobileTypeId: typeFilter || 'all',
    isActive: activeFilter,
    search: debouncedSearch,
  });

  const { cursor, limit, pageNumber, goToNext, goToPrev, changeLimit } =
    useCursorPagination(filterKey, 25);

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

  const { data: response, isLoading, isFetching } = useQuery({
    queryKey: [
      'mobile-units',
      {
        branchId: effectiveBranchParam ?? 'all',
        groupId: groupFilter || 'all',
        mobileTypeId: typeFilter || 'all',
        isActive: activeFilter,
        search: debouncedSearch,
        cursor: cursor ?? 'first',
        limit,
      },
    ],
    queryFn: () =>
      mobileUnitsApi.listMobileUnits({
        branchId: effectiveBranchParam,
        groupId: groupFilter || null,
        mobileTypeId: typeFilter || null,
        isActive: isActiveParam,
        search: debouncedSearch,
        cursor,
        limit,
      }),
    staleTime: 60_000,
    placeholderData: (prev) => prev,
  });

  const mobileUnits = response?.data ?? [];
  const pagination = response?.pagination;

  const uniqueGroupsInView = new Set(mobileUnits.map((m) => m.groupCode)).size;

  const scopeLabel = selectedBranch
    ? `${selectedBranch.name} (${selectedBranch.departmentCode})`
    : 'Todas las sucursales';

  return (
    <div className="flex flex-col gap-6 pb-8">
      {/* Encabezado */}
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold tracking-[-0.03em] text-[var(--text-primary)]">
            Móviles
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Emparejamiento operativo Conductor, Vehículo y Propietario ·{' '}
            <strong className="font-semibold text-[var(--text-primary)]">
              {scopeLabel}
            </strong>
          </p>
        </div>

        <Link to="/mobile-units/new">
          <Button
            variant="primary"
            leftIcon={<Plus className="h-4 w-4" strokeWidth={2.1} />}
          >
            Nuevo móvil
          </Button>
        </Link>
      </section>

      {/* KPIs Bento */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[13px] font-medium text-[var(--text-secondary)]">
                Móviles en página
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]">
                <Radio className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="tabular-nums text-[30px] font-bold tracking-[-0.03em] text-[var(--text-primary)]">
                {mobileUnits.length}
              </span>
              <span className="text-xs text-[var(--text-tertiary)]">
                página {pageNumber}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card variant="warm">
          <CardContent className="p-5">
            <p className="text-[13px] font-medium text-[var(--text-secondary)]">
              Filtro operativo
            </p>
            <div className="mt-3.5 flex items-baseline gap-2.5">
              <Badge
                variant={
                  activeFilter === 'ACTIVE'
                    ? 'success'
                    : activeFilter === 'INACTIVE'
                      ? 'neutral'
                      : 'info'
                }
              >
                {activeFilter === 'ALL'
                  ? 'Todos los móviles'
                  : activeFilter === 'ACTIVE'
                    ? 'Solo activos'
                    : 'Solo inactivos'}
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[13px] font-medium text-[var(--text-secondary)]">
                Grupos representados
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]">
                <Layers className="h-4 w-4" />
              </span>
            </div>
            <p className="tabular-nums mt-3 text-[30px] font-bold tracking-[-0.03em] text-[var(--text-primary)]">
              {uniqueGroupsInView}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-[13px] font-medium text-[var(--text-secondary)]">
              Catálogos activos
            </p>
            <div className="mt-3.5 flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
              <span className="tabular-nums rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-2.5 py-1">
                {groups.length} grupos
              </span>
              <span className="tabular-nums rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-2.5 py-1">
                {types.length} tipos
              </span>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Filtros + Listado */}
      <Card>
        <CardHeader className="gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Listado de unidades móviles</CardTitle>
              <CardDescription>
                Filtra por estado, grupo, tipo o busca por número de móvil, placa o CI.
              </CardDescription>
            </div>
            {isFetching && !isLoading && (
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-tertiary)]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Actualizando...
              </span>
            )}
          </div>

          <div className="flex flex-col gap-3">
            <div
              role="tablist"
              aria-label="Filtrar móviles por estado"
              className="flex flex-wrap items-center gap-1.5"
            >
              {ACTIVE_TABS.map((tab) => {
                const active = activeFilter === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveFilter(tab.value)}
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

            <div className="grid gap-3 md:grid-cols-3">
              <DropdownSelect
                ariaLabel="Filtrar por grupo"
                placeholder="Todos los grupos"
                clearable
                clearLabel="Todos los grupos"
                value={groupFilter}
                onChange={setGroupFilter}
                options={groups.map((g) => ({ value: g.id, label: g.name }))}
                triggerClassName="h-[42px]"
              />

              <DropdownSelect
                ariaLabel="Filtrar por tipo de móvil"
                placeholder="Todos los tipos"
                clearable
                clearLabel="Todos los tipos"
                value={typeFilter}
                onChange={setTypeFilter}
                options={types.map((t) => ({ value: t.id, label: t.name }))}
                triggerClassName="h-[42px]"
              />

              <div className="relative flex items-center">
                <Search
                  className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--text-tertiary)]"
                  strokeWidth={1.8}
                />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Nro. móvil, placa o CI..."
                  aria-label="Buscar móviles"
                  className="h-[42px] w-full rounded-[14px] border border-[var(--border-input)] bg-[var(--bg-input)] pl-10 pr-4 text-[13.5px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] transition-colors focus:border-[var(--action-primary-bg)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]"
                />
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-4">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2.5 py-14 text-sm text-[var(--text-secondary)]">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--text-primary)]" />
              <span>Cargando móviles...</span>
            </div>
          ) : mobileUnits.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-[18px] border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] py-14 text-center px-4">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-tertiary)]">
                <Radio className="h-5 w-5" />
              </span>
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
            <>
              {/* Vista móvil */}
              <div className="flex flex-col gap-3 md:hidden">
                {mobileUnits.map((unit) => {
                  const driverName = `${unit.firstName} ${unit.lastName}`.trim();
                  return (
                    <div
                      key={unit.id}
                      className="flex flex-col gap-3 rounded-[18px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <Link
                          to={`/mobile-units/${unit.id}`}
                          className="flex items-center gap-3 min-w-0"
                        >
                          <span className="tabular-nums inline-flex h-10 min-w-[54px] shrink-0 items-center justify-center rounded-[12px] bg-[#0B0B0D] px-2.5 text-sm font-bold text-[#DBF168]">
                            #{unit.mobileNumber}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[var(--text-primary)]">
                              {driverName}
                            </p>
                            <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] tabular-nums">
                              <CarFront className="h-3.5 w-3.5 text-[var(--text-tertiary)]" />
                              {unit.plate}
                            </p>
                          </div>
                        </Link>
                        <Badge variant="neutral" showDot={false}>
                          {unit.groupName}
                        </Badge>
                      </div>

                      <div className="flex items-center justify-end gap-1.5 border-t border-[var(--border-row)] pt-3">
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
                    </div>
                  );
                })}
              </div>

              {/* Vista escritorio */}
              <div className="hidden overflow-x-auto rounded-[18px] border border-[var(--border-subtle)] md:block">
                <table className="w-full min-w-[660px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[11.5px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                      <th className="px-4 py-3">Móvil</th>
                      <th className="px-4 py-3">Conductor</th>
                      <th className="px-4 py-3">Placa</th>
                      <th className="px-4 py-3">Grupo</th>
                      <th className="px-4 py-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-row)] bg-[var(--bg-surface)] text-[13.5px]">
                    {mobileUnits.map((unit) => {
                      const driverName =
                        `${unit.firstName} ${unit.lastName}`.trim();

                      return (
                        <tr
                          key={unit.id}
                          className="group transition-colors hover:bg-[var(--bg-surface-muted)]/60"
                        >
                          <td className="px-4 py-3.5">
                            <Link
                              to={`/mobile-units/${unit.id}`}
                              className="inline-flex items-center"
                            >
                              <span className="tabular-nums inline-flex h-9 min-w-[54px] items-center justify-center rounded-[11px] bg-[#0B0B0D] px-2.5 text-sm font-bold text-[#DBF168]">
                                #{unit.mobileNumber}
                              </span>
                            </Link>
                          </td>

                          <td className="px-4 py-3.5">
                            <Link
                              to={`/mobile-units/${unit.id}`}
                              className="font-semibold text-[var(--text-primary)] group-hover:underline"
                            >
                              {driverName}
                            </Link>
                          </td>

                          <td className="px-4 py-3.5">
                            <span className="inline-flex items-center gap-1.5 tabular-nums font-bold text-[var(--text-primary)]">
                              <CarFront className="h-4 w-4 text-[var(--text-tertiary)]" />
                              {unit.plate}
                            </span>
                          </td>

                          <td className="px-4 py-3.5">
                            <Badge variant="neutral" showDot={false}>
                              {unit.groupName} ({unit.groupCode})
                            </Badge>
                          </td>

                          <td className="px-4 py-3.5 text-right">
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
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <CursorPaginationBar
                itemCount={mobileUnits.length}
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
    </div>
  );
}
