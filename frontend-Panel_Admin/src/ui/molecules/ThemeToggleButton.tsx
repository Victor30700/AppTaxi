import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../lib/cn';

interface ThemeToggleButtonProps {
  className?: string;
  showLabel?: boolean;
}

/**
 * Interruptor táctil tipo píldora para alternar entre Modo Claro y Modo Oscuro.
 */
export function ThemeToggleButton({
  className,
  showLabel = false,
}: ThemeToggleButtonProps) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
      title={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
      className={cn(
        'inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[13px] font-medium text-[var(--text-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-[transform,background-color,border-color] duration-150 hover:bg-[var(--bg-surface-muted)] hover:border-[var(--border-input-hover)] active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] cursor-pointer',
        showLabel ? 'w-11 px-0 sm:w-auto sm:px-4' : 'w-11 px-0',
        className,
      )}
    >
      {isDark ? (
        <Sun className="h-4 w-4 shrink-0 text-[var(--accent-lime)]" strokeWidth={1.9} />
      ) : (
        <Moon className="h-4 w-4 shrink-0 text-[var(--text-primary)]" strokeWidth={1.9} />
      )}
      {showLabel && (
        <span className="hidden sm:inline">
          {isDark ? 'Modo claro' : 'Modo oscuro'}
        </span>
      )}
    </button>
  );
}
