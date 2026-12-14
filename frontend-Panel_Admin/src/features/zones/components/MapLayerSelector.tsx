import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Compass,
  Globe,
  Layers,
  Map as MapIcon,
} from 'lucide-react';
import { cn } from '../../../lib/cn';

export type MapStyleKind = 'mapcn' | 'streets' | 'satellite';

interface MapLayerOption {
  value: MapStyleKind;
  label: string;
  description: string;
  icon: typeof MapIcon;
  badge?: string;
}

const LAYER_OPTIONS: readonly MapLayerOption[] = [
  {
    value: 'mapcn',
    label: 'Vectorial',
    description: 'Adaptado a claro y oscuro',
    icon: Compass,
  },
  {
    value: 'streets',
    label: 'Calles',
    description: 'Mapa urbano estándar',
    icon: MapIcon,
  },
  {
    value: 'satellite',
    label: 'Satélite',
    description: 'Vista aérea',
    icon: Globe,
  },
] as const;

interface MapLayerSelectorProps {
  value: MapStyleKind;
  onChange: (next: MapStyleKind) => void;
}

export function MapLayerSelector({ value, onChange }: MapLayerSelectorProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const activeOption =
    LAYER_OPTIONS.find((opt) => opt.value === value) ?? LAYER_OPTIONS[0];

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open]);

  return (
    <div
      ref={rootRef}
      className="pointer-events-auto absolute right-3.5 top-3.5 z-[420]"
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Capas del mapa: ${activeOption.label}`}
        className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]/95 px-3.5 text-xs font-semibold text-[var(--text-primary)] shadow-[var(--glass-shadow)] backdrop-blur-md transition hover:bg-[var(--bg-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
      >
        <Layers className="h-4 w-4 text-[var(--text-secondary)]" />
        <span>{activeOption.label}</span>
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 text-[var(--text-muted)] transition-transform duration-150',
            open && 'rotate-180',
          )}
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Seleccionar tipo de mapa"
          className="absolute right-0 mt-2 w-[232px] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1.5 shadow-[var(--shadow-modal)]"
        >
          <p className="px-2.5 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-[0.07em] text-[var(--text-muted)]">
            Estilo de mapa
          </p>
          <div className="space-y-0.5">
            {LAYER_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isSelected}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={cn(
                    'flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]',
                    isSelected
                      ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-ink)]'
                      : 'text-[var(--text-primary)] hover:bg-[var(--bg-card-subtle)]',
                  )}
                >
                  <Icon
                    className={cn(
                      'h-4 w-4 shrink-0',
                      isSelected
                        ? 'text-[var(--action-primary-ink)]'
                        : 'text-[var(--text-secondary)]',
                    )}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-xs font-semibold">
                      <span>{opt.label}</span>
                      {opt.badge && (
                        <span
                          className={cn(
                            'rounded-full px-1.5 py-0.2 text-[9px] font-bold uppercase tracking-wider',
                            isSelected
                              ? 'bg-white/20 text-[var(--action-primary-ink)]'
                              : 'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]',
                          )}
                        >
                          {opt.badge}
                        </span>
                      )}
                    </span>
                    <span
                      className={cn(
                        'block truncate text-[10.5px]',
                        isSelected
                          ? 'text-[var(--action-primary-ink)]/80'
                          : 'text-[var(--text-muted)]',
                      )}
                    >
                      {opt.description}
                    </span>
                  </span>
                  {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
