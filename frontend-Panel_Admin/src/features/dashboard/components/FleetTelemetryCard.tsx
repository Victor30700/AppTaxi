import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CarFront,
  Handshake,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Card, CardContent, CardHeader, CardTitle } from '../../../components/ui';
import { cn } from '../../../lib/cn';

type TelemetryTab = 'fleet' | 'verification' | 'ownership';

interface TelemetrySegment {
  id: string;
  label: string;
  sublabel: string;
  count: number;
  color: string;
  glow: string;
  pillBg: string;
  pillText: string;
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

const TABS: Array<{
  id: TelemetryTab;
  label: string;
  icon: typeof CarFront;
}> = [
  { id: 'fleet', label: 'Flota', icon: CarFront },
  { id: 'verification', label: 'Verificación CI', icon: ShieldCheck },
  { id: 'ownership', label: 'Móviles y Socios', icon: Handshake },
];

/**
 * Tarjeta premium de telemetría operativa con anillo radial multi-segmento interactivo
 * inspirada en los anillos luminosos de image1OScuro.png e image2Claro.png.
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
          label: 'Asignados a móvil',
          sublabel: 'Operando en unidad activa',
          count: assignedVehicles,
          color: '#f5c518',
          glow: 'rgba(245, 197, 24, 0.55)',
          pillBg: 'rgba(245, 197, 24, 0.16)',
          pillText: 'var(--status-warning-text)',
          to: '/vehicles',
        },
        {
          id: 'available',
          label: 'Disponibles',
          sublabel: 'Listos para emparejar',
          count: availableVehicles,
          color: '#22c55e',
          glow: 'rgba(34, 197, 94, 0.55)',
          pillBg: 'var(--status-success-bg)',
          pillText: 'var(--status-success-text)',
          to: '/vehicles',
        },
        {
          id: 'maintenance',
          label: 'En mantenimiento',
          sublabel: 'Revisión o taller temporal',
          count: maintenanceVehicles,
          color: '#fb923c',
          glow: 'rgba(251, 146, 60, 0.5)',
          pillBg: 'rgba(251, 146, 60, 0.16)',
          pillText: '#fb923c',
          to: '/vehicles',
        },
        {
          id: 'inactive',
          label: 'Inactivos',
          sublabel: 'Fuera de circulación',
          count: inactiveVehicles,
          color: '#71717a',
          glow: 'rgba(113, 113, 122, 0.35)',
          pillBg: 'var(--status-neutral-bg)',
          pillText: 'var(--status-neutral-text)',
          to: '/vehicles',
        },
      ];
      return {
        total: totalVehicles,
        headlineValue: `${pct(assignedVehicles, totalVehicles)}%`,
        headlineLabel: 'Ocupación de flota',
        footerLink: '/vehicles',
        footerLabel: 'Gestionar vehículos',
        ambientColor: 'rgba(245, 197, 24, 0.16)',
        segments,
      };
    }

    if (activeTab === 'verification') {
      const segments: TelemetrySegment[] = [
        {
          id: 'approved',
          label: 'CI Aprobado',
          sublabel: 'Documentación verificada y vigente',
          count: approvedDrivers,
          color: '#22c55e',
          glow: 'rgba(34, 197, 94, 0.55)',
          pillBg: 'var(--status-success-bg)',
          pillText: 'var(--status-success-text)',
          to: '/drivers',
        },
        {
          id: 'pending',
          label: 'Pendientes de revisión',
          sublabel: 'Esperando validación administrativa',
          count: pendingDrivers,
          color: '#f5c518',
          glow: 'rgba(245, 197, 24, 0.55)',
          pillBg: 'var(--status-warning-bg)',
          pillText: 'var(--status-warning-text)',
          to: '/drivers',
        },
        {
          id: 'rejected',
          label: 'Rechazados',
          sublabel: 'Requieren corregir fotos o datos',
          count: rejectedDrivers,
          color: '#ef4444',
          glow: 'rgba(239, 68, 68, 0.5)',
          pillBg: 'var(--status-danger-bg)',
          pillText: 'var(--status-danger-text)',
          to: '/drivers',
        },
      ];
      return {
        total: totalDrivers,
        headlineValue: `${pct(approvedDrivers, totalDrivers)}%`,
        headlineLabel: 'CIs verificados',
        footerLink: '/drivers',
        footerLabel: 'Revisar conductores',
        ambientColor: 'rgba(34, 197, 94, 0.15)',
        segments,
      };
    }

    const segments: TelemetrySegment[] = [
      {
        id: 'mobile-active',
        label: 'Móviles activos',
        sublabel: 'Unidades emparejadas en servicio',
        count: activeMobiles,
        color: '#22c55e',
        glow: 'rgba(34, 197, 94, 0.55)',
        pillBg: 'var(--status-success-bg)',
        pillText: 'var(--status-success-text)',
        to: '/mobile-units',
      },
      {
        id: 'mobile-inactive',
        label: 'Móviles inactivos',
        sublabel: 'Unidades pausadas o liberadas',
        count: inactiveMobiles,
        color: '#71717a',
        glow: 'rgba(113, 113, 122, 0.35)',
        pillBg: 'var(--status-neutral-bg)',
        pillText: 'var(--status-neutral-text)',
        to: '/mobile-units',
      },
      {
        id: 'partners-socios',
        label: 'Socios activos',
        sublabel: 'Propietarios titulares en directorio',
        count: activeSocios,
        color: '#f5c518',
        glow: 'rgba(245, 197, 24, 0.55)',
        pillBg: 'var(--status-warning-bg)',
        pillText: 'var(--status-warning-text)',
        to: '/partners',
      },
      {
        id: 'partners-tenants',
        label: 'Inquilinos activos',
        sublabel: 'Propietarios / afiliados inquilinos',
        count: activeTenants,
        color: '#38bdf8',
        glow: 'rgba(56, 189, 248, 0.45)',
        pillBg: 'rgba(56, 189, 248, 0.14)',
        pillText: '#38bdf8',
        to: '/partners',
      },
    ];
    return {
      total: totalMobiles + activeSocios + activeTenants,
      headlineValue: `${activeMobiles}`,
      headlineLabel: activeMobiles === 1 ? 'Móvil activo' : 'Móviles activos',
      footerLink: '/mobile-units',
      footerLabel: 'Ver todos los móviles',
      ambientColor: 'rgba(245, 197, 24, 0.15)',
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

  // Cálculo geométrico del anillo SVG
  const size = 192;
  const strokeWidth = 15;
  const radius = (size - strokeWidth) / 2 - 6;
  const circumference = 2 * Math.PI * radius;

  const nonZeroSegments = viewConfig.segments.filter((s) => s.count > 0);
  const gapPx = nonZeroSegments.length > 1 ? 8 : 0;

  let accumulatedLength = 0;
  const renderedArcs = nonZeroSegments.map((seg) => {
    const rawLength = (seg.count / viewConfig.total) * circumference;
    const drawLength = Math.max(4, rawLength - gapPx);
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
    ? `${hoveredSegment.label} (${pct(hoveredSegment.count, viewConfig.total)}%)`
    : viewConfig.total === 0
      ? 'Sin registros'
      : viewConfig.headlineLabel;

  const fleetPct = pct(assignedVehicles, totalVehicles);
  const verifyPct = pct(approvedDrivers, totalDrivers);
  const mobilesPct = pct(activeMobiles, totalMobiles);

  return (
    <Card variant="elevated" className="relative overflow-hidden lg:col-span-7">
      {/* Halo ambiental dinámico detrás del anillo */}
      <div
        aria-hidden="true"
        style={{ background: `radial-gradient(circle, ${viewConfig.ambientColor} 0%, transparent 68%)` }}
        className="pointer-events-none absolute -left-12 top-16 h-64 w-64 rounded-full blur-2xl transition-all duration-500"
      />

      <CardHeader className="relative z-10 flex-row flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <CardTitle className="text-[17px]">Estado de la flota</CardTitle>
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-yellow)]" />
          ) : (
            <Badge variant="success">En vivo</Badge>
          )}
        </div>

        {/* Selector segmentado estilo Apple */}
        <div
          role="tablist"
          aria-label="Dimensión operativa"
          className="glass-pill inline-flex items-center gap-1 rounded-full p-1"
        >
          {TABS.map(({ id, label, icon: Icon }) => {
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
                  'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all duration-150 active:scale-[0.97] cursor-pointer',
                  isActive
                    ? 'bg-[var(--brand-yellow)] text-[#111311] shadow-[0_4px_14px_-3px_rgba(245,197,24,0.55)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                )}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.9} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </CardHeader>

      <CardContent className="relative z-10 flex flex-col gap-6 pt-5">
        {/* Cuerpo principal: Anillo radial + Leyenda interactiva */}
        <div className="grid items-center gap-6 md:grid-cols-12">
          {/* Anillo SVG luminoso */}
          <div className="relative mx-auto flex h-[196px] w-[196px] items-center justify-center md:col-span-5">
            <svg
              viewBox={`0 0 ${size} ${size}`}
              className="h-full w-full -rotate-90 overflow-visible"
              aria-label={viewConfig.headlineLabel}
            >
              {/* Pista base de cristal */}
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="var(--border-subtle)"
                strokeWidth={strokeWidth}
              />

              {/* Segmentos activos con brillo */}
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
                    strokeWidth={isHighlighted ? strokeWidth + 2.5 : strokeWidth}
                    strokeLinecap="round"
                    strokeDasharray={`${arc.drawLength} ${circumference}`}
                    strokeDashoffset={arc.dashOffset}
                    onMouseEnter={() => setHoveredId(arc.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    style={{
                      filter: `drop-shadow(0 0 ${isHighlighted ? 12 : 7}px ${arc.glow})`,
                      opacity: isDimmed ? 0.28 : 1,
                    }}
                    className="cursor-pointer transition-[stroke-dasharray,stroke-dashoffset,stroke-width,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  />
                );
              })}
            </svg>

            {/* Lectura central del anillo */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
              <span className="tabular-nums text-[34px] font-extrabold leading-none tracking-[-0.03em] text-[var(--text-primary)]">
                {centerPrimary}
              </span>
              <span className="mt-1.5 line-clamp-2 text-[11.5px] font-medium leading-tight text-[var(--text-secondary)]">
                {centerSecondary}
              </span>
            </div>
          </div>

          {/* Leyenda interactiva con pills de conteo */}
          <div className="flex flex-col gap-2 md:col-span-7">
            {viewConfig.segments.map((seg) => {
              const segPct = pct(seg.count, viewConfig.total);
              const isHighlighted = hoveredId === seg.id;
              return (
                <Link
                  key={seg.id}
                  to={seg.to}
                  onMouseEnter={() => setHoveredId(seg.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  className={cn(
                    'group flex items-center justify-between gap-3 rounded-[14px] border px-3.5 py-2.5 transition-all duration-150',
                    isHighlighted
                      ? 'border-[var(--glass-border-strong)] bg-[var(--bg-surface-muted)] translate-x-0.5'
                      : 'border-transparent bg-[var(--bg-surface-muted)]/45 hover:border-[var(--border-subtle)] hover:bg-[var(--bg-surface-muted)]',
                  )}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      style={{
                        backgroundColor: seg.color,
                        boxShadow: `0 0 10px ${seg.glow}`,
                      }}
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-[var(--text-primary)]">
                        {seg.label}
                      </p>
                      <p className="truncate text-[11px] text-[var(--text-tertiary)]">
                        {seg.sublabel}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="tabular-nums text-[11.5px] text-[var(--text-tertiary)]">
                      {segPct}%
                    </span>
                    <span
                      style={{
                        backgroundColor: seg.pillBg,
                        color: seg.pillText,
                      }}
                      className="tabular-nums inline-flex min-w-[34px] items-center justify-center rounded-full px-2.5 py-0.5 text-xs font-bold"
                    >
                      {seg.count}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Franja inferior de pulso cruzado (3 indicadores clicables) */}
        <div className="grid grid-cols-3 gap-2.5 border-t border-[var(--border-subtle)] pt-4">
          <button
            type="button"
            onClick={() => {
              setActiveTab('fleet');
              setHoveredId(null);
            }}
            className={cn(
              'rounded-[12px] border p-3 text-left transition-all cursor-pointer',
              activeTab === 'fleet'
                ? 'border-[var(--brand-yellow)]/45 bg-[var(--brand-yellow)]/[0.08]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/55 hover:border-[var(--glass-border-strong)]',
            )}
          >
            <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
              <span>Ocupación</span>
              <span className="tabular-nums font-bold text-[var(--text-primary)]">
                {fleetPct}%
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--status-neutral-bg)]">
              <div
                style={{ width: `${fleetPct}%` }}
                className="h-full rounded-full bg-[#f5c518] transition-all duration-500"
              />
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('verification');
              setHoveredId(null);
            }}
            className={cn(
              'rounded-[12px] border p-3 text-left transition-all cursor-pointer',
              activeTab === 'verification'
                ? 'border-emerald-500/45 bg-emerald-500/[0.08]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/55 hover:border-[var(--glass-border-strong)]',
            )}
          >
            <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
              <span>CIs aprobados</span>
              <span className="tabular-nums font-bold text-[var(--text-primary)]">
                {verifyPct}%
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--status-neutral-bg)]">
              <div
                style={{ width: `${verifyPct}%` }}
                className="h-full rounded-full bg-[#22c55e] transition-all duration-500"
              />
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('ownership');
              setHoveredId(null);
            }}
            className={cn(
              'rounded-[12px] border p-3 text-left transition-all cursor-pointer',
              activeTab === 'ownership'
                ? 'border-[var(--brand-yellow)]/45 bg-[var(--brand-yellow)]/[0.08]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/55 hover:border-[var(--glass-border-strong)]',
            )}
          >
            <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
              <span>Móviles activos</span>
              <span className="tabular-nums font-bold text-[var(--text-primary)]">
                {mobilesPct}%
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--status-neutral-bg)]">
              <div
                style={{ width: `${mobilesPct}%` }}
                className="h-full rounded-full bg-gradient-to-r from-[#f5c518] to-[#22c55e] transition-all duration-500"
              />
            </div>
          </button>
        </div>

        {/* Enlace de acción discreto al pie */}
        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs">
          <span className="text-[var(--text-tertiary)]">
            Pasa el cursor sobre el anillo o las filas para inspeccionar
          </span>
          <Link
            to={viewConfig.footerLink}
            className="inline-flex items-center gap-1 font-semibold text-[var(--brand-yellow)] hover:underline"
          >
            <span>{viewConfig.footerLabel}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
