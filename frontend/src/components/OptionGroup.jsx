/** A group of radio options drawn as selectable cards. Real radio inputs underneath, so
 *  keyboard (arrow keys) and screen readers work. */
export default function OptionGroup({ legend, name, options, value, onChange, error, columns = 1 }) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-deep">{legend}</legend>
      <div className={`mt-2 grid gap-2 ${columns === 3 ? "sm:grid-cols-3" : ""}`}>
        {options.map((o) => (
          <label key={o.value} className="cursor-pointer">
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              className="peer sr-only"
            />
            <span className="block h-full rounded-2xl border border-sage bg-white px-4 py-3.5 transition hover:border-brand/50 peer-checked:border-deep peer-checked:bg-sage/35 peer-checked:ring-2 peer-checked:ring-deep peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent">
              <span className="block text-sm font-semibold text-deep">{o.label}</span>
              {o.description && <span className="mt-0.5 block text-sm text-muted">{o.description}</span>}
            </span>
          </label>
        ))}
      </div>
      {error && <p className="mt-1.5 text-sm font-medium text-red-700">{error}</p>}
    </fieldset>
  );
}
