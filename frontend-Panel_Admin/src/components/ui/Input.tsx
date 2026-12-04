import {
  forwardRef,
  useId,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '../../lib/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leftIcon?: ReactNode;
  rightSlot?: ReactNode;
  containerClassName?: string;
}

/**
 * Campo de texto translúcido con foco luminoso, soporte de solo lectura y toggle de contraseña.
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    label,
    hint,
    error,
    leftIcon,
    rightSlot,
    type = 'text',
    id,
    readOnly,
    disabled,
    className,
    containerClassName,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const isPasswordField = type === 'password';
  const [showPassword, setShowPassword] = useState(false);

  const effectiveType = isPasswordField
    ? showPassword
      ? 'text'
      : 'password'
    : type;

  const hasRightElement = isPasswordField || Boolean(rightSlot);

  return (
    <div className={cn('flex flex-col gap-1.5', containerClassName)}>
      {label && (
        <label
          htmlFor={inputId}
          className="text-[13px] font-medium text-[var(--text-primary)]"
        >
          {label}
        </label>
      )}

      <div className="relative flex items-center">
        {leftIcon && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 flex items-center text-[var(--text-tertiary)]"
          >
            {leftIcon}
          </span>
        )}

        <input
          ref={ref}
          id={inputId}
          type={effectiveType}
          readOnly={readOnly}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined
          }
          className={cn(
            'h-[44px] w-full rounded-[12px] border text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] backdrop-blur-md transition-[border-color,background-color,box-shadow] duration-150 focus:outline-none',
            readOnly
              ? 'border-dashed border-[var(--border-dashed)] bg-[var(--bg-input-readonly)] text-[var(--text-secondary)] font-medium'
              : disabled
                ? 'cursor-not-allowed border-[var(--border-subtle)] bg-[var(--bg-input-disabled)] text-[var(--text-tertiary)]'
                : 'border-[var(--border-input)] bg-[var(--bg-input)] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] hover:border-[var(--glass-border-strong)] focus:border-[var(--brand-yellow)] focus:ring-2 focus:ring-[var(--focus-ring)]',
            error &&
              !disabled &&
              'border-[var(--status-danger-dot)] focus:border-[var(--status-danger-dot)] focus:ring-red-500/25',
            leftIcon ? 'pl-10' : 'pl-3.5',
            hasRightElement ? 'pr-10' : 'pr-3.5',
            className,
          )}
          {...props}
        />

        {isPasswordField ? (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={
              showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
            }
            className="absolute right-2.5 flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-tertiary)] transition-colors hover:bg-[var(--glass-pill-bg)] hover:text-[var(--text-primary)] active:scale-95 cursor-pointer"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" strokeWidth={1.75} />
            ) : (
              <Eye className="h-4 w-4" strokeWidth={1.75} />
            )}
          </button>
        ) : (
          rightSlot && (
            <span className="absolute right-3 flex items-center text-[var(--text-tertiary)]">
              {rightSlot}
            </span>
          )
        )}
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
});
