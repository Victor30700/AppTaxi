import { CarFront, Users } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { cn } from '../../../lib/cn';

/**
 * Selector pill/tabs para alternar entre Kardex de Vehículos y Conductores.
 */
export function KardexSectionTabs() {
  return (
    <div
      role="tablist"
      aria-label="Secciones de Kardex"
      className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1 shadow-xs"
    >
      <NavLink
        to="/kardex/vehicles"
        role="tab"
        className={({ isActive }) =>
          cn(
            'inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-semibold transition-all',
            isActive
              ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-ink)] shadow-xs'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]',
          )
        }
      >
        <CarFront className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
        <span>Vehículos</span>
      </NavLink>

      <NavLink
        to="/kardex/drivers"
        role="tab"
        className={({ isActive }) =>
          cn(
            'inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-semibold transition-all',
            isActive
              ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-ink)] shadow-xs'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]',
          )
        }
      >
        <Users className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
        <span>Conductores</span>
      </NavLink>
    </div>
  );
}
