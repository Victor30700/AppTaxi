import { forwardRef, useId, type SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../lib/cn';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
  placeholder?: string;
  options: SelectOption[];
  containerClassName?: string;
}

/**
 * Selector HTML estilizado (legacy — preferir DropdownSelect en nuevas vistas).
 */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  {
    label,
    hint,
    error,
    placeholder,
    options,
    id,
    disabled,
    className,
    containerClassName,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const selectId = id ?? generatedId;

  return (
    <div className={cn('flex flex-col gap-1.5', containerClassName)}>
      {label && (
        <label
          htmlFor={selectId}
          className="text-[13px] font-medium text-[var(--text-primary)]"
        >
          {label}
        </label>
      )}

      <div className="relative flex items-center">
        <select
          ref={ref}
          id={selectId}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? `${selectId}-error` : hint ? `${selectId}-hint` : undefined
          }
          className={cn(
            'h-[44px] w-full appearance-none rounded-[12px] border pl-3.5 pr-10 text-sm text-[var(--text-primary)] backdrop-blur-md transition-[border-color,background-color,box-shadow] duration-150 focus:outline-none',
            disabled
              ? 'cursor-not-allowed border-[var(--border-subtle)] bg-[var(--bg-input-disabled)] text-[var(--text-tertiary)]'
              : 'cursor-pointer border-[var(--border-input)] bg-[var(--bg-input)] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] hover:border-[var(--glass-border-strong)] focus:border-[var(--brand-yellow)] focus:ring-2 focus:ring-[var(--focus-ring)]',
            error &&
              !disabled &&
              'border-[var(--status-danger-dot)] focus:border-[var(--status-danger-dot)] focus:ring-red-500/25',
            className,
          )}
          {...props}
        >
          {placeholder && (
            <option value="" className="bg-[var(--glass-bg-solid)] text-[var(--text-tertiary)]">
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option
              key={opt.value}
              value={opt.value}
              disabled={opt.disabled}
              className="bg-[var(--glass-bg-solid)] text-[var(--text-primary)]"
            >
              {opt.label}
            </option>
          ))}
        </select>

        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute right-3.5 h-4 w-4 text-[var(--text-tertiary)]"
          strokeWidth={1.75}
        />
      </div>

      {error ? (
        <p
          id={`${selectId}-error`}
          role="alert"
          className="text-xs font-medium text-[var(--status-danger-text)]"
        >
          {error}
        </p>
      ) : (
        hint && (
          <p
            id={`${selectId}-hint`}
            className="text-xs text-[var(--text-secondary)]"
          >
            {hint}
          </p>
        )
      )}
    </div>
  );
});
