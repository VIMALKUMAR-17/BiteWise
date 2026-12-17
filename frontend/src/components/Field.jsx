import { Eye, EyeOff } from "lucide-react";
import { useId, useState } from "react";

export function inputClasses({ error = false, hasAdornment = false, className = "" } = {}) {
  return `w-full rounded-xl border bg-white px-3.5 py-2.5 text-base text-deep transition placeholder:text-muted focus:border-brand ${
    hasAdornment ? "pr-14" : ""
  } ${error ? "border-red-700" : "border-sage"} ${className}`;
}

/** Labelled text input with hint, error and an optional right-hand adornment (units, show/hide). */
export default function Field({ label, hint, error, adornment, className = "", ...inputProps }) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-semibold text-deep">
        {label}
      </label>
      <div className="relative mt-1.5">
        <input
          id={id}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={describedBy}
          className={inputClasses({ error: Boolean(error), hasAdornment: Boolean(adornment) })}
          {...inputProps}
        />
        {adornment && <div className="absolute inset-y-0 right-1.5 flex items-center text-sm text-forest/80">{adornment}</div>}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-red-700">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-1.5 text-sm text-forest/80">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

/** Labelled select input matching Field styling and accessibility wiring. */
export function SelectField({ label, hint, error, className = "", children, ...selectProps }) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-semibold text-deep">
        {label}
      </label>
      <select
        id={id}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={describedBy}
        className={`mt-1.5 ${inputClasses({ error: Boolean(error) })}`}
        {...selectProps}
      >
        {children}
      </select>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-red-700">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-1.5 text-sm text-forest/80">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

export function PasswordField(props) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <Field
      {...props}
      type={visible ? "text" : "password"}
      adornment={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg text-forest hover:bg-forest/10"
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </button>
      }
    />
  );
}
