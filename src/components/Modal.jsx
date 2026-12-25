import { useEffect } from "react";
import { createPortal } from "react-dom";

export function BottomSheet({ open, onClose, title, subtitle, children }) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="no-print fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4">
      <button
        type="button"
        aria-label="Tutup"
        onClick={onClose}
        className="animate-backdrop fixed inset-0 bg-ink/45 backdrop-blur-[2px]"
      />
      <div className="animate-sheet relative z-10 flex max-h-[85dvh] w-full max-w-[430px] flex-col overflow-hidden rounded-t-[26px] bg-white shadow-[0_-12px_40px_rgba(11,18,32,0.18)] sm:rounded-[26px]">
        <div className="flex shrink-0 justify-center pt-2.5 pb-1 sm:hidden">
          <span className="h-1 w-10 rounded-full bg-slate-200" />
        </div>
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-line px-5 pt-3 pb-3.5">
          <div className="min-w-0">
            <h3 className="text-[15.5px] font-extrabold tracking-tight text-ink">{title}</h3>
            {subtitle ? <p className="mt-0.5 text-[11px] font-medium text-muted">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-chip text-body transition-colors hover:bg-slate-200"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3">
              <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = "Lanjutkan",
  cancelLabel = "Batal",
  danger = false,
  loading = false,
}) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="no-print fixed inset-0 z-[60] flex items-center justify-center p-5">
      <button
        type="button"
        aria-label="Tutup"
        onClick={onClose}
        className="animate-backdrop fixed inset-0 bg-ink/45 backdrop-blur-[2px]"
      />
      <div className="animate-sheet relative z-10 w-full max-w-[360px] rounded-[24px] bg-white p-5 shadow-[0_20px_50px_rgba(11,18,32,0.22)]">
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-[14px] ${
            danger ? "bg-red-soft text-red" : "bg-soft text-brand-dark"
          }`}
        >
          {danger ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 3.5 22 20.5H2L12 3.5Z" strokeLinejoin="round" />
              <path d="M12 9.5v4.8M12 17.3v.5" strokeLinecap="round" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="9" />
              <path d="m8.5 12.2 2.4 2.4 4.8-5.1" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </div>
        <h3 className="mt-3.5 text-[15.5px] font-extrabold tracking-tight text-ink">{title}</h3>
        <p className="mt-1.5 text-[12px] font-medium leading-relaxed text-body">{message}</p>
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-[14px] border border-line bg-white px-4 py-2.5 text-[12.5px] font-bold text-body transition-colors hover:bg-mist"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`rounded-[14px] px-4 py-2.5 text-[12.5px] font-bold text-white transition-all active:scale-[0.98] disabled:opacity-50 ${
              danger ? "bg-red hover:bg-red-700" : "bg-brand hover:bg-brand-dark"
            }`}
          >
            {loading ? "Memproses…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
