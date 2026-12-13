import { useMemo, useState } from 'react';
import { ArrowUpRight, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '../../../lib/cn';

type TelemetryTab = 'fleet' | 'verification' | 'ownership';

interface TelemetrySegment {
  id: string;
  label: string;
  count: number;
  color: string;
  to: string;
}

export interface FleetTelemetryCardProps {
  isLoading?: boolean;
  totalVehicles: number;
  assignedVehicles: number;
  availableVehicles: number;
  maintenanceVehicles: number;
  inactiveVehicles: number;
  totalDrivers: number;
  approvedDrivers: number;
  pendingDrivers: number;
  rejectedDrivers: number;
  totalMobiles: number;
  activeMobiles: number;
  activeSocios: number;
  activeTenants: number;
}

function pct(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 100);
}

const TABS: Array<{ id: TelemetryTab; label: string }> = [
  { id: 'fleet', label: 'Flota' },
  { id: 'verification', label: 'CI' },
  { id: 'ownership', label: 'Socios' },
];

/**
 * Tarjeta Bento Obsidiana con gráfico de anillo segmentado en vivo.
 * Paleta oficial de la referencia: #DBF168 (Lima), #688AF1 (Periwinkle), #8FD9BF (Menta), #8E86C6 (Lavanda).
 */
export function FleetTelemetryCard({
  isLoading = false,
  totalVehicles,
  assignedVehicles,
  availableVehicles,
  maintenanceVehicles,
  inactiveVehicles,
  totalDrivers,
  approvedDrivers,
  pendingDrivers,
  rejectedDrivers,
  totalMobiles,
  activeMobiles,
  activeSocios,
  activeTenants,
}: FleetTelemetryCardProps) {
  const [activeTab, setActiveTab] = useState<TelemetryTab>('fleet');
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const inactiveMobiles = Math.max(0, totalMobiles - activeMobiles);

  const viewConfig = useMemo(() => {
    if (activeTab === 'fleet') {
      const segments: TelemetrySegment[] = [
        {
          id: 'assigned',
          label: 'Asignados',
          count: assignedVehicles,
          color: 'var(--accent-lime)',
          to: '/vehicles',
        },
        {
          id: 'available',
          label: 'Disponibles',
          count: availableVehicles,
          color: 'var(--accent-mint)',
          to: '/vehicles',
        },
        {
          id: 'maintenance',
          label: 'Taller',
          count: maintenanceVehicles,
          color: 'var(--accent-periwinkle)',
          to: '/vehicles',
        },
        {
          id: 'inactive',
          label: 'Inactivos',
          count: inactiveVehicles,
          color: 'var(--accent-lavender)',
          to: '/vehicles',
        },
      ];
      return {
        title: 'Estado de flota',
        total: totalVehicles,
        headlineValue: String(totalVehicles),
        headlineLabel: 'Vehículos',
        footerLink: '/vehicles',
        footerLabel: 'Ver vehículos',
        segments,
      };
    }

    if (activeTab === 'verification') {
      const segments: TelemetrySegment[] = [
        {
          id: 'approved',
          label: 'Aprobados',
          count: approvedDrivers,
          color: 'var(--accent-mint)',
          to: '/drivers',
        },
        {
          id: 'pending',
          label: 'Pendientes',
          count: pendingDrivers,
          color: 'var(--accent-lime)',
          to: '/drivers',
        },
        {
          id: 'rejected',
          label: 'Rechazados',
          count: rejectedDrivers,
          color: 'var(--accent-lavender)',
          to: '/drivers',
        },
      ];
      return {
        title: 'Verificación CI',
        total: totalDrivers,
        headlineValue: String(totalDrivers),
        headlineLabel: 'Conductores',
        footerLink: '/drivers',
        footerLabel: 'Ver conductores',
        segments,
      };
    }

    const segments: TelemetrySegment[] = [
      {
        id: 'mobile-active',
        label: 'Móviles activos',
        count: activeMobiles,
        color: 'var(--accent-lime)',
        to: '/mobile-units',
      },
      {
        id: 'mobile-inactive',
        label: 'Móviles inactivos',
        count: inactiveMobiles,
        color: 'var(--accent-lavender)',
        to: '/mobile-units',
      },
      {
        id: 'partners-socios',
        label: 'Socios',
        count: activeSocios,
        color: 'var(--accent-periwinkle)',
        to: '/partners',
      },
      {
        id: 'partners-tenants',
        label: 'Inquilinos',
        count: activeTenants,
        color: 'var(--accent-mint)',
        to: '/partners',
      },
    ];
    return {
      title: 'Móviles y socios',
      total: totalMobiles + activeSocios + activeTenants,
      headlineValue: String(activeMobiles),
      headlineLabel: 'Móviles activos',
      footerLink: '/mobile-units',
      footerLabel: 'Ver móviles',
      segments,
    };
  }, [
    activeTab,
    assignedVehicles,
    availableVehicles,
    maintenanceVehicles,
    inactiveVehicles,
    totalVehicles,
    approvedDrivers,
    pendingDrivers,
    rejectedDrivers,
    totalDrivers,
    activeMobiles,
    inactiveMobiles,
    totalMobiles,
    activeSocios,
    activeTenants,
  ]);

  // Geometría del anillo SVG (grueso y redondeado como en la referencia)
  const size = 212;
  const strokeWidth = 24;
  const radius = (size - strokeWidth) / 2 - 4;
  const circumference = 2 * Math.PI * radius;

  const nonZeroSegments = viewConfig.segments.filter((s) => s.count > 0);
  const gapPx = nonZeroSegments.length > 1 ? 14 : 0;

  let accumulatedLength = 0;
  const renderedArcs = nonZeroSegments.map((seg) => {
    const rawLength = (seg.count / viewConfig.total) * circumference;
    const drawLength = Math.max(6, rawLength - gapPx);
    const dashOffset = -accumulatedLength;
    accumulatedLength += rawLength;
    return {
      ...seg,
      drawLength,
      dashOffset,
    };
  });

  const hoveredSegment = hoveredId
    ? viewConfig.segments.find((s) => s.id === hoveredId) ?? null
    : null;

  const centerPrimary = hoveredSegment
    ? String(hoveredSegment.count)
    : viewConfig.total === 0
      ? '0'
      : viewConfig.headlineValue;

  const centerSecondary = hoveredSegment
    ? `${hoveredSegment.label} · ${pct(hoveredSegment.count, viewConfig.total)}%`
    : viewConfig.total === 0
      ? 'Sin datos'
      : viewConfig.headlineLabel;

  return (
    <section className="bento-card-obsidian flex flex-col justify-between rounded-[26px] p-6 text-white">
      {/* Cabecera */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-white">
            {viewConfig.title}
          </h2>
          {isLoading && (
            <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-lime)]" />
          )}
        </div>

        {/* Selector de pestaña minimalista */}
        <div
          role="tablist"
          aria-label="Categoría de resumen"
          className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.06] p-1"
        >
          {TABS.map(({ id, label }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setActiveTab(id);
                  setHoveredId(null);
                }}
                className={cn(
                  'rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition-colors cursor-pointer',
                  isActive
                    ? 'bg-[var(--accent-lime)] text-[var(--accent-lime-ink)]'
                    : 'text-zinc-400 hover:text-white',
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Anillo SVG central */}
      <div className="relative mx-auto my-6 flex h-[212px] w-[212px] items-center justify-center">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="h-full w-full -rotate-90 overflow-visible"
          aria-label={viewConfig.title}
        >
          {/* Pista base */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth={strokeWidth}
          />

          {renderedArcs.map((arc) => {
            const isDimmed = hoveredId !== null && hoveredId !== arc.id;
            const isHighlighted = hoveredId === arc.id;
            return (
              <circle
                key={arc.id}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={arc.color}
                strokeWidth={isHighlighted ? strokeWidth + 3 : strokeWidth}
                strokeLinecap="round"
                strokeDasharray={`${arc.drawLength} ${circumference}`}
                strokeDashoffset={arc.dashOffset}
                onMouseEnter={() => setHoveredId(arc.id)}
                onMouseLeave={() => setHoveredId(null)}
                style={{ opacity: isDimmed ? 0.3 : 1 }}
                className="cursor-pointer transition-[stroke-dasharray,stroke-dashoffset,stroke-width,opacity] duration-300 ease-out"
              />
            );
          })}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
          <span className="tabular-nums text-[34px] font-bold leading-none tracking-[-0.03em] text-white">
            {centerPrimary}
          </span>
          <span className="mt-1.5 text-xs font-medium text-zinc-400">
            {centerSecondary}
          </span>
        </div>
      </div>

      {/* Leyenda limpia estilo referencia */}
      <div className="grid grid-cols-2 gap-2">
        {viewConfig.segments.map((seg) => {
          const isHighlighted = hoveredId === seg.id;
          return (
            <Link
              key={seg.id}
              to={seg.to}
              onMouseEnter={() => setHoveredId(seg.id)}
              onMouseLeave={() => setHoveredId(null)}
              className={cn(
                'flex items-center justify-between gap-2 rounded-[14px] px-3 py-2 text-xs transition-colors',
                isHighlighted
                  ? 'bg-white/[0.12] text-white'
                  : 'bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08] hover:text-white',
              )}
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  style={{ backgroundColor: seg.color }}
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                />
                <span className="truncate font-medium">{seg.label}</span>
              </span>
              <span className="tabular-nums font-bold text-white">
                {seg.count}
              </span>
            </Link>
          );
        })}
      </div>

      {/* Enlace discreto */}
      <div className="mt-4 flex justify-end border-t border-white/10 pt-3">
        <Link
          to={viewConfig.footerLink}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-lime)] hover:underline"
        >
          <span>{viewConfig.footerLabel}</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </section>
  );
}
