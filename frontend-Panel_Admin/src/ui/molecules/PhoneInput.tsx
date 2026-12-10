import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '../../lib/cn';
import {
  getPhoneCountryByDialCode,
  PHONE_COUNTRIES,
  PhoneCountryCode,
} from '../../lib/phone-countries';
import { CountryFlagSvg } from '../atoms/CountryFlag';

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
  const [menuStyle, setMenuStyle] = useState<CSSProperties | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const selected = getPhoneCountryByDialCode(countryCode);
  const supportsPopover =
    typeof HTMLElement !== 'undefined' && 'popover' in HTMLElement.prototype;

  const updateMenuPosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const menuWidth = 224;
    const estimatedHeight = 230;
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUpward = spaceBelow < estimatedHeight + 12 && spaceAbove > spaceBelow;
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - menuWidth - 8));

    if (openUpward) {
      setMenuStyle({
        position: 'fixed',
        left,
        bottom: Math.max(8, window.innerHeight - rect.top + 6),
        width: menuWidth,
        zIndex: 70,
      });
    } else {
      setMenuStyle({
        position: 'fixed',
        left,
        top: rect.bottom + 6,
        width: menuWidth,
        zIndex: 70,
      });
    }
  }, []);

  useLayoutEffect(() => {
    if (!menuOpen) {
      setMenuStyle(null);
      return;
    }
    updateMenuPosition();
  }, [menuOpen, updateMenuPosition]);

  useLayoutEffect(() => {
    const el = menuRef.current as (HTMLDivElement & {
      showPopover?: () => void;
      hidePopover?: () => void;
    }) | null;
    if (!menuOpen || !menuStyle || !el || !supportsPopover) return;
    try {
      if (!el.matches(':popover-open')) {
        el.showPopover?.();
      }
    } catch {
      // noop
    }
    return () => {
      try {
        if (el.matches(':popover-open')) {
          el.hidePopover?.();
        }
      } catch {
        // noop
      }
    };
  }, [menuOpen, menuStyle, supportsPopover]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        dropdownRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setMenuOpen(false);
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc, true);
    window.addEventListener('resize', updateMenuPosition);
    window.addEventListener('scroll', updateMenuPosition, true);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc, true);
      window.removeEventListener('resize', updateMenuPosition);
      window.removeEventListener('scroll', updateMenuPosition, true);
    };
  }, [menuOpen, updateMenuPosition]);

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
            ref={triggerRef}
            type="button"
            disabled={disabled}
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-haspopup="listbox"
            aria-label={`Código de país: ${selected.name} ${selected.dialCode}`}
            className={cn(
              'flex h-[46px] items-center gap-2 rounded-[14px] border border-[var(--border-input)] bg-[var(--bg-input)] px-3 text-base sm:text-[13.5px] font-semibold text-[var(--text-primary)] transition-[border-color,background-color,box-shadow] duration-150 hover:border-[var(--border-input-hover)] focus-visible:border-[var(--focus-border)] focus-visible:bg-[var(--bg-input-focus)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--focus-ring)] cursor-pointer disabled:cursor-not-allowed disabled:opacity-55',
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

          {menuOpen &&
            menuStyle &&
            createPortal(
              <div
                ref={menuRef}
                role="listbox"
                aria-label="Seleccionar país"
                {...(supportsPopover ? ({ popover: 'manual' } as Record<string, string>) : {})}
                style={menuStyle}
                className="apptaxi-popover bento-card overflow-hidden rounded-[18px] p-1.5 shadow-[var(--modal-shadow)]"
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
                        ? 'bg-[var(--accent-lime)] text-[var(--accent-lime-ink)] font-semibold'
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
              </div>,
              triggerRef.current?.closest('dialog') ?? document.body,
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
            'tabular-nums h-[46px] min-w-0 flex-1 rounded-[14px] border px-4 text-base sm:text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] transition-[border-color,background-color,box-shadow] duration-150 focus:outline-none',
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
