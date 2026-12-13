import { cn } from '../../lib/cn';

export interface FilterPillOption<T extends string = string> {
  value: T;
  label: string;
  count?: number;
}

export interface FilterPillsProps<T extends string = string> {
  options: FilterPillOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  disabled?: boolean;
  className?: string;
}

/**
 * Grupo de pills de filtro con contraste garantizado en Modo Claro y Oscuro
 * mediante tokens semánticos (--action-primary-bg / --action-primary-ink).
 */
export function FilterPills<T extends string = string>({
  options,
  value,
  onChange,
  ariaLabel = 'Filtros',
  disabled = false,
  className,
}: FilterPillsProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'flex flex-wrap items-center gap-1.5 transition-opacity',
        disabled && 'pointer-events-none opacity-45',
        className,
      )}
    >
      {options.map((opt) => {
        const isActive = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(opt.value)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer',
              isActive
                ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-ink)] shadow-sm'
                : 'border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
            )}
          >
            <span>{opt.label}</span>
            {typeof opt.count === 'number' && (
              <span className="tabular-nums opacity-75">{opt.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
