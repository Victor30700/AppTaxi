import { cn } from '../../lib/cn';
import { getInitials } from '../../lib/formatters';

export type AvatarSize = 'sm' | 'md' | 'lg' | 'xl';
export type AvatarVariant = 'lime' | 'obsidian';

export interface AvatarProps {
  src?: string | null;
  name?: string | null;
  size?: AvatarSize;
  variant?: AvatarVariant;
  className?: string;
}

const SIZE_CLASSES: Record<AvatarSize, string> = {
  sm: 'h-9 w-9 text-xs',
  md: 'h-10 w-10 text-xs',
  lg: 'h-12 w-12 text-sm',
  xl: 'h-28 w-28 text-2xl border-4 border-[var(--bg-canvas)] shadow-[0_12px_28px_-12px_rgba(11,11,13,0.35)]',
};

const VARIANT_CLASSES: Record<AvatarVariant, string> = {
  lime: 'bg-[var(--accent-lime)] text-[var(--accent-lime-ink)]',
  obsidian: 'bg-[var(--anchor-surface-bg)] text-[var(--anchor-surface-ink)]',
};

/**
 * Avatar circular de usuario/conductor con soporte de imagen o iniciales.
 */
export function Avatar({
  src,
  name,
  size = 'md',
  variant = 'lime',
  className,
}: AvatarProps) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold',
        SIZE_CLASSES[size],
        VARIANT_CLASSES[variant],
        className,
      )}
    >
      {src ? (
        <img
          src={src}
          alt={name ?? 'Avatar'}
          className="h-full w-full object-cover"
        />
      ) : (
        getInitials(name)
      )}
    </span>
  );
}
