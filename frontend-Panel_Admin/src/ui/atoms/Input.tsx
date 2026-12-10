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
 * Campo de texto limpio con contraste accesible, soporte de solo lectura y toggle de contraseña navegable por teclado.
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
          className="text-[13px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]"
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
            'h-[46px] w-full rounded-[14px] border text-base sm:text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] transition-[border-color,background-color,box-shadow] duration-150 focus:outline-none',
            readOnly
              ? 'border-dashed border-[var(--border-dashed)] bg-[var(--bg-input-readonly)] text-[var(--text-secondary)] font-medium'
              : disabled
                ? 'cursor-not-allowed border-[var(--border-subtle)] bg-[var(--bg-input-disabled)] text-[var(--text-tertiary)]'
                : 'border-[var(--border-input)] bg-[var(--bg-input)] hover:border-[var(--border-input-hover)] focus:border-[var(--focus-border)] focus:bg-[var(--bg-input-focus)] focus:ring-4 focus:ring-[var(--focus-ring)]',
            error &&
              !disabled &&
              'border-[var(--status-danger-dot)] focus:border-[var(--status-danger-dot)] focus:ring-red-500/20',
            leftIcon ? 'pl-10' : 'pl-4',
            hasRightElement ? 'pr-11' : 'pr-4',
            className,
          )}
          {...props}
        />

        {isPasswordField ? (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={
              showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
            }
            aria-pressed={showPassword}
            className="absolute right-2 flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-tertiary)] transition-colors hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] active:scale-95 cursor-pointer"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" strokeWidth={1.8} />
            ) : (
              <Eye className="h-4 w-4" strokeWidth={1.8} />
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
