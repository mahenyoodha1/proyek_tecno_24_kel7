export function Field({ label, hint, ...props }) {
  return (
    <label className="block">
      <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-muted">{label}</span>
      <input
        {...props}
        className="mt-1.5 w-full rounded-[12px] border border-[#E6ECF2] bg-white px-3.5 py-[11px] text-[13px] font-semibold text-ink outline-none placeholder:font-medium placeholder:text-muted/70 focus:border-brand"
      />
      {hint ? <span className="mt-1 block text-[10px] font-medium text-muted">{hint}</span> : null}
    </label>
  );
}

export function FieldArea({ label, hint, ...props }) {
  return (
    <label className="block">
      <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-muted">{label}</span>
      <textarea
        {...props}
        className="mt-1.5 w-full rounded-[12px] border border-[#E6ECF2] bg-white px-3.5 py-[11px] text-[13px] font-semibold text-ink outline-none placeholder:font-medium placeholder:text-muted/70 focus:border-brand"
      />
      {hint ? <span className="mt-1 block text-[10px] font-medium text-muted">{hint}</span> : null}
    </label>
  );
}
