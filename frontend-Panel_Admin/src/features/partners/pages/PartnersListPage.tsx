import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Handshake,
  Loader2,
  Pencil,
  Plus,
  Search,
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
  formatDateBo,
  formatPartnerAffiliateType,
  getInitials,
} from '../../../lib/formatters';
import type {
  PartnerAffiliateType,
  PartnerView,
} from '../../../types/partner.types';
import { partnersApi } from '../api/partners.api';
import { PartnerFormModal } from '../components/PartnerFormModal';

const TYPE_TABS: Array<{ value: PartnerAffiliateType | 'ALL'; label: string }> =
  [
    { value: 'ALL', label: 'Todos' },
    { value: 'SOCIO', label: 'Socios' },
    { value: 'INQUILINO', label: 'Inquilinos' },
  ];

const ACTIVE_FILTERS: Array<{ value: 'ALL' | 'ACTIVE' | 'INACTIVE'; label: string }> =
  [
    { value: 'ALL', label: 'Todos' },
    { value: 'ACTIVE', label: 'Activos' },
    { value: 'INACTIVE', label: 'Inactivos' },
  ];

export function PartnersListPage() {
  const { user } = useAuth();
  const { branches, selectedBranch, selectedBranchId } = useBranch();
  const isGlobalAdmin = user?.role === 'ADMIN';

  const [typeFilter, setTypeFilter] = useState<PartnerAffiliateType | 'ALL'>(
    'ALL',
  );
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>(
    'ALL',
  );
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 300);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPartner, setEditingPartner] = useState<PartnerView | null>(null);

  const effectiveBranchParam = isGlobalAdmin ? selectedBranchId : undefined;
  const isActiveParam =
    activeFilter === 'ALL' ? null : activeFilter === 'ACTIVE';

  const filterKey = JSON.stringify({
    branchId: effectiveBranchParam ?? 'all',
    typeFilter,
    activeFilter,
    search: debouncedSearch,
  });

  const { cursor, limit, pageNumber, goToNext, goToPrev, changeLimit } =
    useCursorPagination(filterKey, 25);

  const {
    data: response,
    isLoading,
    isFetching,
  } = useQuery({
    queryKey: [
      'partners',
      {
        branchId: effectiveBranchParam ?? 'all',
        affiliateType: typeFilter,
        isActive: activeFilter,
        search: debouncedSearch,
        cursor: cursor ?? 'first',
        limit,
      },
    ],
    queryFn: () =>
      partnersApi.listPartners({
        branchId: effectiveBranchParam,
        affiliateType: typeFilter === 'ALL' ? null : typeFilter,
        isActive: isActiveParam,
        search: debouncedSearch,
        cursor,
        limit,
      }),
    staleTime: 60_000,
  });

  const partners = response?.data ?? [];
  const pagination = response?.pagination;

  const sociosCount = partners.filter((p) => p.affiliateType === 'SOCIO').length;
  const inquilinosCount = partners.filter(
    (p) => p.affiliateType === 'INQUILINO',
  ).length;
  const activeCount = partners.filter((p) => p.isActive).length;

  const branchNameById = new Map(
    branches.map((b) => [b.id, `${b.departmentCode} · ${b.name}`]),
  );

  const scopeLabel = selectedBranch
    ? `${selectedBranch.name} (${selectedBranch.departmentCode})`
    : 'Todas las sucursales';

  const openCreateModal = () => {
    setEditingPartner(null);
    setModalOpen(true);
  };

  const openEditModal = (partner: PartnerView) => {
    setEditingPartner(partner);
    setModalOpen(true);
  };

  return (
    <div className="flex flex-col gap-6 pb-8">
      {/* Encabezado */}
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold tracking-[-0.025em] text-[var(--text-primary)]">
            Socios e inquilinos
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Propietarios de línea y vehículo · Alcance:{' '}
            <strong className="font-semibold text-[var(--text-primary)]">
              {scopeLabel}
            </strong>
          </p>
        </div>

        <Button
          variant="primary"
          leftIcon={<Plus className="h-4 w-4" strokeWidth={2.1} />}
          onClick={openCreateModal}
        >
          Nuevo socio
        </Button>
      </section>

      {/* KPIs reales */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-[13px] font-medium text-[var(--text-secondary)]">
              Total registrados
            </p>
            <p className="tabular-nums mt-2 text-[30px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              {partners.length}
            </p>
          </CardContent>
        </Card>

        <Card variant="warm">
          <CardContent className="p-5">
            <p className="text-[13px] font-medium text-[var(--text-secondary)]">
              Socios titulares
            </p>
            <p className="tabular-nums mt-2 text-[30px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              {sociosCount}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-[13px] font-medium text-[var(--text-secondary)]">
              Inquilinos
            </p>
            <p className="tabular-nums mt-2 text-[30px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              {inquilinosCount}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-[13px] font-medium text-[var(--text-secondary)]">
              Activos
            </p>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="tabular-nums text-[30px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                {activeCount}
              </span>
              <Badge variant="success">Habilitados</Badge>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Filtros + Tabla */}
      <Card>
        <CardHeader className="gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Directorio de propietarios</CardTitle>
              <CardDescription>
                Busca por nombre, apellido o celular y filtra por tipo de afiliado o estado.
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
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                {TYPE_TABS.map((tab) => (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => setTypeFilter(tab.value)}
                    className={cn(
                      'rounded-[10px] px-3.5 py-2 text-xs font-semibold transition-all active:scale-[0.97] cursor-pointer',
                      typeFilter === tab.value
                        ? 'bg-[var(--brand-yellow)] text-[var(--brand-yellow-ink)] shadow-[var(--brand-yellow-glow)]'
                        : 'glass-pill text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="hidden h-5 w-px bg-[var(--border-subtle)] sm:block" />

              <div className="flex items-center gap-1.5">
                {ACTIVE_FILTERS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setActiveFilter(opt.value)}
                    className={cn(
                      'rounded-[10px] px-3 py-2 text-xs font-medium transition-all active:scale-[0.97] cursor-pointer',
                      activeFilter === opt.value
                        ? 'border border-[var(--glass-border-strong)] bg-[var(--bg-surface-muted)] text-[var(--text-primary)] font-semibold'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-tertiary)]"
                strokeWidth={1.75}
              />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por nombre o celular..."
                aria-label="Buscar socios"
                className="glass-pill h-10 w-full rounded-full pl-10 pr-4 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:border-[var(--brand-yellow)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]"
              />
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-4">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2.5 py-14 text-sm text-[var(--text-secondary)]">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-yellow)]" />
              <span>Cargando socios...</span>
            </div>
          ) : partners.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-14 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-tertiary)]">
                <Handshake className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  No se encontraron socios ni inquilinos
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Registra un socio propietario o ajusta los filtros activos.
                </p>
              </div>
              <Button variant="primary" size="sm" onClick={openCreateModal}>
                Registrar socio
              </Button>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-[11.5px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                    <th className="py-3 pr-4">Nombre completo</th>
                    <th className="px-4 py-3">Celular</th>
                    <th className="px-4 py-3">Fecha de ingreso</th>
                    <th className="px-4 py-3">Tipo</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="py-3 pl-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-row)] text-[13.5px]">
                  {partners.map((partner) => (
                    <tr
                      key={partner.id}
                      className="transition-colors hover:bg-[var(--bg-surface-muted)]/70"
                    >
                      <td className="py-3.5 pr-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--glass-border-strong)] bg-[var(--brand-yellow)]/15 text-xs font-bold text-[var(--brand-yellow)]">
                            {getInitials(partner.fullName)}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[var(--text-primary)]">
                              {partner.fullName}
                            </p>
                            {isGlobalAdmin && !selectedBranchId && (
                              <p className="text-[11px] text-[var(--text-tertiary)]">
                                {branchNameById.get(partner.branchId) ?? ''}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="tabular-nums px-4 py-3.5 font-medium text-[var(--text-primary)]">
                        {partner.phone}
                      </td>

                      <td className="tabular-nums px-4 py-3.5 text-[var(--text-secondary)]">
                        {formatDateBo(partner.entryDate)}
                      </td>

                      <td className="px-4 py-3.5">
                        <Badge
                          variant={
                            partner.affiliateType === 'SOCIO'
                              ? 'warning'
                              : 'success'
                          }
                        >
                          {formatPartnerAffiliateType(partner.affiliateType)}
                        </Badge>
                      </td>

                      <td className="px-4 py-3.5">
                        <Badge variant={partner.isActive ? 'success' : 'neutral'}>
                          {partner.isActive ? 'Activo' : 'Inactivo'}
                        </Badge>
                      </td>

                      <td className="py-3.5 pl-4 text-right">
                        <Button
                          variant="secondary"
                          size="sm"
                          leftIcon={<Pencil className="h-3.5 w-3.5" />}
                          onClick={() => openEditModal(partner)}
                        >
                          Editar
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <CursorPaginationBar
              itemCount={partners.length}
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

      <PartnerFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        partner={editingPartner}
      />
    </div>
  );
}
