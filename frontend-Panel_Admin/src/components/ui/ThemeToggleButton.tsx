import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../lib/cn';

interface ThemeToggleButtonProps {
  className?: string;
  showLabel?: boolean;
}

/**
 * Botón cápsula de cristal esmerilado para alternar entre Modo Claro y Modo Oscuro.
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
        'glass-pill inline-flex h-10 items-center justify-center gap-2 rounded-full px-3.5 text-[13px] font-medium text-[var(--text-primary)] transition-[transform,background-color,border-color] duration-150 active:scale-[0.96] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] cursor-pointer',
        !showLabel && 'w-10 px-0',
        className,
      )}
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-[var(--brand-yellow)]" strokeWidth={1.75} />
      ) : (
        <Moon className="h-4 w-4 text-[var(--text-secondary)]" strokeWidth={1.75} />
      )}
      {showLabel && <span>{isDark ? 'Claro' : 'Oscuro'}</span>}
    </button>
  );
}
