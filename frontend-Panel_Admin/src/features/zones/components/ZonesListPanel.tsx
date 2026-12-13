import {
  Loader2,
  LocateFixed,
  MapPinOff,
  Pencil,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { cn } from '../../../lib/cn';
import { Badge, FilterPills } from '../../../ui';
import { formatAreaSqm } from '../lib/zone-constants';
import type { ZoneView } from '../types/zone.types';

export type ZoneStatusFilter = 'all' | 'active' | 'inactive';

interface ZonesListPanelProps {
  zones: ZoneView[];
  isLoading: boolean;
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: ZoneStatusFilter;
  onStatusFilterChange: (value: ZoneStatusFilter) => void;
  selectedZoneId: string | null;
  disabledActions: boolean;
  onFocusZone: (zone: ZoneView) => void;
  onEditZone: (zone: ZoneView) => void;
  onDeleteZone: (zone: ZoneView) => void;
}

const STATUS_FILTER_OPTIONS: { value: ZoneStatusFilter; label: string }[] = [
  { value: 'all', label: 'Todas' },
  { value: 'active', label: 'Activas' },
  { value: 'inactive', label: 'Inactivas' },
];

export function ZonesListPanel({
  zones,
  isLoading,
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  selectedZoneId,
  disabledActions,
  onFocusZone,
  onEditZone,
  onDeleteZone,
}: ZonesListPanelProps) {
  return (
    <aside
      aria-label="Gestión de polígonos"
      className="bento-card flex flex-col overflow-hidden lg:h-[calc(100dvh-132px)]"
    >
      {/* Cabecera del panel lateral */}
      <div className="border-b border-[var(--border-subtle)] px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold tracking-tight text-[var(--text-primary)]">
              Gestión de Polígonos
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Edita, busca o elimina zonas registradas
            </p>
          </div>
          <span className="tabular-nums inline-flex h-7 min-w-7 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card-subtle)] px-2.5 text-xs font-semibold text-[var(--text-primary)]">
            {zones.length}
          </span>
        </div>

        {/* Buscador semántico */}
        <search className="mt-3.5 block">
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Buscar por nombre de zona"
              aria-label="Buscar por nombre de zona"
              className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card-subtle)] pl-10 pr-9 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition focus:border-[var(--border-strong)] focus:bg-[var(--bg-card)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] sm:text-[13px]"
            />
            {search && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-[var(--text-muted)] transition hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </search>

        {/* Filtro rápido de estado */}
        <div className="mt-3">
          <FilterPills
            options={STATUS_FILTER_OPTIONS}
            value={statusFilter}
            onChange={onStatusFilterChange}
            ariaLabel="Filtrar zonas por estado"
          />
        </div>
      </div>

      {/* Encabezado de columnas */}
      <div className="grid grid-cols-[28px_minmax(0,1fr)_96px] items-center gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-card-subtle)] px-5 py-2 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
        <span>#</span>
        <span>Zona</span>
        <span className="text-right">Acciones</span>
      </div>

      {/* Listado scrolleable */}
      <div className="min-h-[260px] flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="flex h-48 items-center justify-center gap-2 text-xs text-[var(--text-muted)]">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Cargando zonas...</span>
          </div>
        ) : zones.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card-subtle)] text-[var(--text-muted)]">
              <MapPinOff className="h-5 w-5" />
            </div>
            <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
              Sin zonas para mostrar
            </p>
            <p className="mt-1 max-w-[230px] text-xs leading-relaxed text-[var(--text-muted)]">
              {search.trim()
                ? 'Prueba con otro nombre o limpia los filtros activos.'
                : 'Presiona «Nueva zona» y haz clic en el mapa para trazar el primer polígono.'}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[var(--border-subtle)]">
            {zones.map((zone, index) => {
              const isSelected = zone.id === selectedZoneId;
              return (
                <li
                  key={zone.id}
                  className={cn(
                    'grid grid-cols-[28px_minmax(0,1fr)_96px] items-center gap-2 px-5 py-3 transition-colors',
                    isSelected
                      ? 'bg-[var(--bg-card-subtle)]'
                      : 'hover:bg-[var(--bg-card-subtle)]/60',
                  )}
                >
                  <span className="tabular-nums text-xs font-medium text-[var(--text-muted)]">
                    {index + 1}
                  </span>

                  <button
                    type="button"
                    onClick={() => onFocusZone(zone)}
                    className="group flex min-w-0 items-start gap-2.5 text-left focus-visible:outline-none"
                  >
                    <span
                      className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/10"
                      style={{ backgroundColor: zone.color }}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold uppercase tracking-[0.01em] text-[var(--text-primary)] group-hover:underline">
                        {zone.name}
                      </span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                        <span className="tabular-nums">
                          {formatAreaSqm(zone.areaSqm)}
                        </span>
                        {!zone.isActive && (
                          <Badge variant="neutral">Inactiva</Badge>
                        )}
                      </span>
                    </span>
                  </button>

                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => onFocusZone(zone)}
                      aria-label={`Centrar ${zone.name} en el mapa`}
                      title="Centrar en mapa"
                      className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                    >
                      <LocateFixed className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditZone(zone)}
                      disabled={disabledActions}
                      aria-label={`Editar zona ${zone.name}`}
                      title="Editar zona"
                      className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteZone(zone)}
                      disabled={disabledActions}
                      aria-label={`Eliminar zona ${zone.name}`}
                      title="Eliminar zona"
                      className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-secondary)] transition hover:bg-[var(--status-error-bg)] hover:text-[var(--status-error-text)] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}
