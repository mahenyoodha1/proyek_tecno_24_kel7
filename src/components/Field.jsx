const base =
  "mt-1.5 w-full rounded-[12px] border bg-white px-3.5 py-[11px] text-[13px] font-semibold text-ink outline-none placeholder:font-medium placeholder:text-muted/70";

function Note({ error, hint }) {
  if (error) return <span className="mt-1 block text-[10px] font-semibold text-red-600">{error}</span>;
  if (hint) return <span className="mt-1 block text-[10px] font-medium text-muted">{hint}</span>;
  return null;
}

const tone = (error) => (error ? "border-red-500 focus:border-red-500" : "border-[#E6ECF2] focus:border-brand");

export function Field({ label, hint, error, ...props }) {
  return (
    <label className="block">
      <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-muted">{label}</span>
      <input {...props} aria-invalid={error ? "true" : undefined} className={`${base} ${tone(error)}`} />
      <Note error={error} hint={hint} />
    </label>
  );
}

export function FieldArea({ label, hint, error, ...props }) {
  return (
    <label className="block">
      <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-muted">{label}</span>
      <textarea {...props} aria-invalid={error ? "true" : undefined} className={`${base} ${tone(error)}`} />
      <Note error={error} hint={hint} />
    </label>
  );
}
