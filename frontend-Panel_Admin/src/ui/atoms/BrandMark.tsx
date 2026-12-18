import { useEffect, useState } from 'react';
import { cn } from '../../lib/cn';

export interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'inverted';
  logoUrl?: string | null;
  alt?: string;
  className?: string;
}

const SIZE_MAP = {
  sm: {
    box: 'h-10 w-10 rounded-[13px]',
    svg: 'h-6 w-6',
    img: 'h-8 w-8',
  },
  md: {
    box: 'h-12 w-12 rounded-[15px]',
    svg: 'h-7 w-7',
    img: 'h-9 w-9',
  },
  lg: {
    box: 'h-14 w-14 rounded-[18px]',
    svg: 'h-8 w-8',
    img: 'h-11 w-11',
  },
} as const;

/**
 * Isotipo institucional: muestra el logotipo personalizado si está configurado,
 * o el monograma geométrico por defecto con nodo GPS en lima eléctrico.
 */
export function BrandMark({
  size = 'md',
  variant = 'default',
  logoUrl,
  alt = 'Logotipo',
  className,
}: BrandMarkProps) {
  const dims = SIZE_MAP[size];
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [logoUrl]);

  const showCustomLogo = Boolean(logoUrl) && !imageFailed;

  return (
    <div
      aria-hidden={!showCustomLogo}
      className={cn(
        'relative flex shrink-0 items-center justify-center overflow-hidden transition-[background-color,border-color,box-shadow,transform] duration-200',
        dims.box,
        showCustomLogo
          ? variant === 'inverted'
            ? 'bg-white shadow-[0_6px_20px_-6px_rgba(0,0,0,0.45)]'
            : 'bg-white border border-[var(--border-subtle)] shadow-[0_8px_22px_-8px_rgba(11,11,13,0.18)] dark:border-white/15 dark:shadow-[0_10px_24px_-10px_rgba(0,0,0,0.65)]'
          : variant === 'inverted'
            ? 'bg-white text-[var(--palette-obsidian-850)] shadow-[0_6px_20px_-6px_rgba(0,0,0,0.45)]'
            : 'bg-[var(--bg-obsidian)] text-white border border-black/10 shadow-[0_8px_22px_-8px_rgba(11,11,13,0.45)] dark:bg-[var(--bg-card-subtle)] dark:border-white/12 dark:shadow-[0_10px_24px_-10px_rgba(0,0,0,0.75)]',
        className,
      )}
    >
      {showCustomLogo ? (
        <img
          src={logoUrl!}
          alt={alt}
          onError={() => setImageFailed(true)}
          className={cn('object-contain', dims.img)}
        />
      ) : (
        <svg
          viewBox="0 0 36 36"
          fill="none"
          className={cn('shrink-0', dims.svg)}
        >
          <path
            d="M9.5 27.5L16.4 11.4C17.05 9.85 18.95 9.85 19.6 11.4L26.5 27.5"
            stroke="currentColor"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M13.6 21.8H22.4"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <circle
            cx="18"
            cy="6.8"
            r="2.9"
            fill={
              variant === 'inverted'
                ? 'var(--palette-obsidian-850)'
                : 'var(--palette-lime-brand)'
            }
          />
        </svg>
      )}
    </div>
  );
}
