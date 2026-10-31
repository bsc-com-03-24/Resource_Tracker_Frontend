import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Shared control styling: red border on error, teal ring on focus (as in the login screen). */
export const controlClasses = (invalid?: boolean) =>
  cn(
    "w-full rounded-control border bg-surface px-3 text-base text-ink placeholder:text-ink-subtle",
    "transition-shadow focus:outline-none focus:ring-2",
    invalid
      ? "border-danger focus:ring-danger/40"
      : "border-border focus:border-teal-focus focus:ring-teal-focus",
    "disabled:cursor-not-allowed disabled:bg-neutral-bg",
  );

export interface FormFieldProps {
  label?: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}

/** Label + control + error/hint wrapper. */
export function FormField({ label, htmlFor, error, hint, children, className }: FormFieldProps) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {label && (
        <label htmlFor={htmlFor} className="text-base font-medium text-ink">
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p role="alert" className="text-base text-danger">
          {error}
        </p>
      ) : hint ? (
        <p className="text-sm text-ink-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  /** Element rendered inside the right edge, e.g. a "Show" toggle. */
  trailing?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, hint, trailing, className, id, ...props },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <FormField label={label} htmlFor={inputId} error={error} hint={hint}>
      <div className="relative">
        <input
          ref={ref}
          id={inputId}
          aria-invalid={!!error || undefined}
          className={cn(controlClasses(!!error), "h-14", trailing ? "pr-20" : undefined, className)}
          {...props}
        />
        {trailing && (
          <div className="absolute inset-y-0 right-3 flex items-center">{trailing}</div>
        )}
      </div>
    </FormField>
  );
});
