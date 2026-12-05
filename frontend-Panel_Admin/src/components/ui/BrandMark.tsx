import { cn } from '../../lib/cn';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'inverted';
  className?: string;
}

const SIZE_MAP = {
  sm: {
    box: 'h-10 w-10 rounded-[13px]',
    svg: 'h-6 w-6',
  },
  md: {
    box: 'h-12 w-12 rounded-[15px]',
    svg: 'h-7 w-7',
  },
  lg: {
    box: 'h-14 w-14 rounded-[18px]',
    svg: 'h-8 w-8',
  },
} as const;

/**
 * Isotipo geométrico oficial de AppTaxi:
 * Monograma de ruta urbana ("A" de trazado vial) + nodo GPS en lima eléctrico (#D4F066).
 * Adaptado automáticamente a Modo Claro (obsidiana) y Modo Oscuro (superficie elevada / invertida).
 */
export function BrandMark({
  size = 'md',
  variant = 'default',
  className,
}: BrandMarkProps) {
  const dims = SIZE_MAP[size];

  return (
    <div
      aria-hidden="true"
      className={cn(
        'relative flex shrink-0 items-center justify-center transition-[background-color,border-color,box-shadow,transform] duration-200',
        dims.box,
        variant === 'inverted'
          ? 'bg-white text-[#0B0B0D] shadow-[0_6px_20px_-6px_rgba(0,0,0,0.45)]'
          : 'bg-[#0B0B0D] text-white border border-black/10 shadow-[0_8px_22px_-8px_rgba(11,11,13,0.45)] dark:bg-[#1E1E25] dark:border-white/12 dark:shadow-[0_10px_24px_-10px_rgba(0,0,0,0.75)]',
        className,
      )}
    >
      <svg
        viewBox="0 0 36 36"
        fill="none"
        className={cn('shrink-0', dims.svg)}
      >
        {/* Trazado vial / monograma A */}
        <path
          d="M9.5 27.5L16.4 11.4C17.05 9.85 18.95 9.85 19.6 11.4L26.5 27.5"
          stroke="currentColor"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Carril horizontal */}
        <path
          d="M13.6 21.8H22.4"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        {/* Nodo GPS en Electric Lime */}
        <circle
          cx="18"
          cy="6.8"
          r="2.9"
          fill={variant === 'inverted' ? '#0B0B0D' : '#D4F066'}
        />
      </svg>
    </div>
  );
}
