import { PhoneCountryCode } from '../../lib/phone-countries';

export interface CountryFlagProps {
  iso: keyof typeof PhoneCountryCode;
  className?: string;
}

/**
 * Banderas SVG vectoriales limpias (sin emojis) para Bolivia, Argentina, Brasil, Perú y Colombia.
 */
export function CountryFlagSvg({
  iso,
  className = 'h-4 w-6 rounded-[3px] shrink-0 shadow-[0_0_0_1px_rgba(0,0,0,0.08)]',
}: CountryFlagProps) {
  switch (iso) {
    case 'BO':
      return (
        <svg viewBox="0 0 24 16" fill="none" className={className} aria-hidden="true">
          <rect width="24" height="5.33" fill="#D52B1E" />
          <rect y="5.33" width="24" height="5.34" fill="#F9E300" />
          <rect y="10.67" width="24" height="5.33" fill="#007934" />
        </svg>
      );
    case 'AR':
      return (
        <svg viewBox="0 0 24 16" fill="none" className={className} aria-hidden="true">
          <rect width="24" height="5.33" fill="#74ACDF" />
          <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
          <rect y="10.67" width="24" height="5.33" fill="#74ACDF" />
          <circle cx="12" cy="8" r="1.7" fill="#F6B40E" />
        </svg>
      );
    case 'BR':
      return (
        <svg viewBox="0 0 24 16" fill="none" className={className} aria-hidden="true">
          <rect width="24" height="16" fill="#009C3B" />
          <polygon points="12,2 21.5,8 12,14 2.5,8" fill="#FFDF00" />
          <circle cx="12" cy="8" r="3.2" fill="#002776" />
          <path
            d="M9.2 7.4C10.9 7.1 13.1 7.6 14.9 8.7"
            stroke="#FFFFFF"
            strokeWidth="0.7"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'PE':
      return (
        <svg viewBox="0 0 24 16" fill="none" className={className} aria-hidden="true">
          <rect width="8" height="16" fill="#D91023" />
          <rect x="8" width="8" height="16" fill="#FFFFFF" />
          <rect x="16" width="8" height="16" fill="#D91023" />
        </svg>
      );
    case 'CO':
      return (
        <svg viewBox="0 0 24 16" fill="none" className={className} aria-hidden="true">
          <rect width="24" height="8" fill="#FCD116" />
          <rect y="8" width="24" height="4" fill="#003893" />
          <rect y="12" width="24" height="4" fill="#CE1126" />
        </svg>
      );
  }
}
