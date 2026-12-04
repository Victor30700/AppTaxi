import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../lib/cn';

interface BrandMarkProps {
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * Ícono premium de AppTaxi (negro obsidiana + amarillo oro) que invierte su contraste
 * automáticamente al alternar entre Modo Claro y Modo Oscuro.
 */
export function BrandMark({ size = 'md', className }: BrandMarkProps) {
  const { isDark } = useTheme();
  const isSm = size === 'sm';

  return (
    <div
      aria-hidden="true"
      className={cn(
        'relative flex shrink-0 items-center justify-center border transition-[background,border-color,box-shadow,color] duration-300',
        isSm ? 'h-10 w-10 rounded-[13px]' : 'h-12 w-12 rounded-[15px]',
        isDark
          ? 'border-[#f5c518]/45 bg-gradient-to-br from-[#232724] via-[#141816] to-[#090b0a] text-[#f5c518] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_8px_22px_-6px_rgba(245,197,24,0.38)]'
          : 'border-black/10 bg-gradient-to-br from-[#ffe066] via-[#f5c518] to-[#d9a306] text-[#111311] shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_8px_20px_-6px_rgba(245,197,24,0.55)]',
        className,
      )}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={cn(
          'transition-transform duration-300',
          isSm ? 'h-[22px] w-[22px]' : 'h-[26px] w-[26px]',
        )}
      >
        {/* Letrero TAXI superior */}
        <rect
          x="8.5"
          y="3.2"
          width="7"
          height="2.4"
          rx="1.1"
          fill="currentColor"
        />
        {/* Carrocería principal */}
        <path
          d="M5.4 10.6L6.8 6.9C7.15 6.05 7.98 5.5 8.9 5.5H15.1C16.02 5.5 16.85 6.05 17.2 6.9L18.6 10.6H5.4Z"
          fill="currentColor"
          opacity="0.92"
        />
        {/* Parabrisas contrastado */}
        <path
          d="M7.7 9.9L8.55 7.65C8.72 7.2 9.15 6.9 9.63 6.9H14.37C14.85 6.9 15.28 7.2 15.45 7.65L16.3 9.9H7.7Z"
          fill={isDark ? '#0e1110' : '#f5c518'}
        />
        {/* Frente / Parachoques */}
        <rect
          x="3.4"
          y="10.4"
          width="17.2"
          height="6.4"
          rx="2.3"
          fill="currentColor"
        />
        {/* Faros delanteros */}
        <circle
          cx="6.8"
          cy="13.6"
          r="1.15"
          fill={isDark ? '#0e1110' : '#fff8d6'}
        />
        <circle
          cx="17.2"
          cy="13.6"
          r="1.15"
          fill={isDark ? '#0e1110' : '#fff8d6'}
        />
        {/* Parrilla central */}
        <rect
          x="9.5"
          y="13"
          width="5"
          height="1.25"
          rx="0.6"
          fill={isDark ? '#0e1110' : '#f5c518'}
        />
        {/* Ruedas */}
        <path
          d="M5.2 16.7H8.1V18.4C8.1 19.12 7.52 19.7 6.8 19.7H6.5C5.78 19.7 5.2 19.12 5.2 18.4V16.7Z"
          fill="currentColor"
        />
        <path
          d="M15.9 16.7H18.8V18.4C18.8 19.12 18.22 19.7 17.5 19.7H17.2C16.48 19.7 15.9 19.12 15.9 18.4V16.7Z"
          fill="currentColor"
        />
      </svg>
    </div>
  );
}
