export function Field({ label, hint, error, prefix, suffix, className = "", ...props }) {
  return (
    <label className={`block ${className}`}>
      <span className="text-[10.5px] font-bold uppercase tracking-[0.07em] text-muted">{label}</span>
      <div
        className={`mt-1.5 flex items-center overflow-hidden rounded-[14px] border bg-white transition-all focus-within:ring-4 ${
          error
            ? "border-red/60 focus-within:border-red focus-within:ring-red/10"
            : "border-line focus-within:border-brand focus-within:ring-brand/10"
        }`}
      >
        {prefix ? <span className="select-none pl-3.5 text-[12.5px] font-bold text-muted">{prefix}</span> : null}
        <input
          {...props}
          aria-invalid={Boolean(error) || undefined}
          className="w-full bg-transparent px-3.5 py-[11.5px] text-[13px] font-semibold text-ink outline-none placeholder:font-medium placeholder:text-muted/65 disabled:cursor-not-allowed disabled:bg-mist/60 disabled:text-body"
        />
        {suffix ? <span className="select-none pr-3.5 text-[11.5px] font-semibold text-muted">{suffix}</span> : null}
      </div>
      {error ? (
        <span className="mt-1 block text-[10.5px] font-semibold text-red">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-[10.5px] font-medium text-muted">{hint}</span>
      ) : null}
    </label>
  );
}

export function FieldSelect({ label, hint, error, children, className = "", ...props }) {
  return (
    <label className={`block ${className}`}>
      <span className="text-[10.5px] font-bold uppercase tracking-[0.07em] text-muted">{label}</span>
      <select
        {...props}
        aria-invalid={Boolean(error) || undefined}
        className={`mt-1.5 w-full rounded-[14px] border bg-white px-3.5 py-[11.5px] text-[13px] font-semibold text-ink outline-none transition-all focus:ring-4 ${
          error
            ? "border-red/60 focus:border-red focus:ring-red/10"
            : "border-line focus:border-brand focus:ring-brand/10"
        }`}
      >
        {children}
      </select>
      {error ? (
        <span className="mt-1 block text-[10.5px] font-semibold text-red">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-[10.5px] font-medium text-muted">{hint}</span>
      ) : null}
    </label>
  );
}

export function FieldArea({ label, hint, error, className = "", ...props }) {
  return (
    <label className={`block ${className}`}>
      <span className="text-[10.5px] font-bold uppercase tracking-[0.07em] text-muted">{label}</span>
      <textarea
        {...props}
        aria-invalid={Boolean(error) || undefined}
        className={`mt-1.5 w-full rounded-[14px] border bg-white px-3.5 py-[11.5px] text-[13px] font-semibold text-ink outline-none transition-all placeholder:font-medium placeholder:text-muted/65 focus:ring-4 disabled:cursor-not-allowed disabled:bg-mist/60 disabled:text-body ${
          error
            ? "border-red/60 focus:border-red focus:ring-red/10"
            : "border-line focus:border-brand focus:ring-brand/10"
        }`}
      />
      {error ? (
        <span className="mt-1 block text-[10.5px] font-semibold text-red">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-[10.5px] font-medium text-muted">{hint}</span>
      ) : null}
    </label>
  );
}
