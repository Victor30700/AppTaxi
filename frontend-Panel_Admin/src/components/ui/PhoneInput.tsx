import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '../../lib/cn';
import {
  getPhoneCountryByDialCode,
  PHONE_COUNTRIES,
  PhoneCountryCode,
} from '../../lib/phone-countries';

/**
 * Banderas SVG vectoriales limpias (sin emojis) para Bolivia, Argentina, Brasil, Perú y Colombia.
 */
export function CountryFlagSvg({
  iso,
  className = 'h-4 w-6 rounded-[3px] shrink-0 shadow-[0_0_0_1px_rgba(0,0,0,0.08)]',
}: {
  iso: keyof typeof PhoneCountryCode;
  className?: string;
}) {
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

export interface PhoneInputProps {
  label?: string;
  countryCode: PhoneCountryCode;
  phoneNumber: string;
  onCountryCodeChange: (code: PhoneCountryCode) => void;
  onPhoneNumberChange: (value: string) => void;
  onBlur?: () => void;
  error?: string;
  hint?: string;
  disabled?: boolean;
  containerClassName?: string;
}

/**
 * Selector de código de país (con bandera SVG) separado visual y lógicamente del número de celular.
 */
export function PhoneInput({
  label = 'Celular',
  countryCode,
  phoneNumber,
  onCountryCodeChange,
  onPhoneNumberChange,
  onBlur,
  error,
  hint,
  disabled,
  containerClassName,
}: PhoneInputProps) {
  const inputId = useId();
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const selected = getPhoneCountryByDialCode(countryCode);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  return (
    <div className={cn('flex flex-col gap-1.5', containerClassName)}>
      {label && (
        <label
          htmlFor={inputId}
          className="text-[13px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]"
        >
          {label}
        </label>
      )}

      <div className="flex items-stretch gap-2.5">
        {/* Selector de código de país con bandera SVG */}
        <div ref={dropdownRef} className="relative shrink-0">
          <button
            type="button"
            disabled={disabled}
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-haspopup="listbox"
            aria-label={`Código de país: ${selected.name} ${selected.dialCode}`}
            className={cn(
              'flex h-[46px] items-center gap-2 rounded-[14px] border border-[var(--border-input)] bg-[var(--bg-input)] px-3 text-[13.5px] font-semibold text-[var(--text-primary)] transition-[border-color,background-color,box-shadow] duration-150 hover:border-[var(--border-input-hover)] focus:border-[var(--focus-border)] focus:bg-[var(--bg-input-focus)] focus:outline-none focus:ring-4 focus:ring-[var(--focus-ring)] cursor-pointer disabled:cursor-not-allowed disabled:opacity-55',
              error && !disabled && 'border-[var(--status-danger-dot)]',
            )}
          >
            <CountryFlagSvg iso={selected.iso} />
            <span className="tabular-nums">{selected.dialCode}</span>
            <ChevronDown
              className={cn(
                'h-3.5 w-3.5 text-[var(--text-tertiary)] transition-transform duration-150',
                menuOpen && 'rotate-180',
              )}
              strokeWidth={2}
            />
          </button>

          {menuOpen && (
            <div
              role="listbox"
              aria-label="Seleccionar país"
              className="bento-card absolute left-0 top-full z-40 mt-2 w-56 overflow-hidden rounded-[18px] p-1.5 shadow-[var(--modal-shadow)]"
            >
              {PHONE_COUNTRIES.map((country) => {
                const isSelected = country.dialCode === selected.dialCode;
                return (
                  <button
                    key={country.iso}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onCountryCodeChange(country.dialCode);
                      setMenuOpen(false);
                    }}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-[12px] px-3 py-2 text-left text-xs transition-colors cursor-pointer',
                      isSelected
                        ? 'bg-[#DBF168] text-[#0B0B0D] font-semibold'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]',
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <CountryFlagSvg iso={country.iso} />
                      <span className="font-medium">{country.name}</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="tabular-nums font-semibold">
                        {country.dialCode}
                      </span>
                      {isSelected && <Check className="h-3.5 w-3.5" />}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Input independiente para el número de celular */}
        <input
          id={inputId}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          disabled={disabled}
          value={phoneNumber}
          placeholder={selected.placeholder}
          onBlur={onBlur}
          onChange={(e) => {
            const digitsOnly = e.target.value.replace(/\D/g, '');
            onPhoneNumberChange(digitsOnly);
          }}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined
          }
          className={cn(
            'tabular-nums h-[46px] min-w-0 flex-1 rounded-[14px] border px-4 text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] transition-[border-color,background-color,box-shadow] duration-150 focus:outline-none',
            disabled
              ? 'cursor-not-allowed border-[var(--border-subtle)] bg-[var(--bg-input-disabled)] text-[var(--text-tertiary)]'
              : 'border-[var(--border-input)] bg-[var(--bg-input)] hover:border-[var(--border-input-hover)] focus:border-[var(--focus-border)] focus:bg-[var(--bg-input-focus)] focus:ring-4 focus:ring-[var(--focus-ring)]',
            error &&
              !disabled &&
              'border-[var(--status-danger-dot)] focus:border-[var(--status-danger-dot)] focus:ring-red-500/20',
          )}
        />
      </div>

      {error ? (
        <p
          id={`${inputId}-error`}
          role="alert"
          className="text-xs font-medium text-[var(--status-danger-text)]"
        >
          {error}
        </p>
      ) : (
        hint && (
          <p
            id={`${inputId}-hint`}
            className="text-xs text-[var(--text-secondary)]"
          >
            {hint}
          </p>
        )
      )}
    </div>
  );
}
