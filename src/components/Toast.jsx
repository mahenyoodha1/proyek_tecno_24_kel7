import { useCallback, useEffect, useRef, useState } from "react";
import { ToastContext } from "../lib/toast";

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);

  const dismiss = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast(null);
  }, []);

  const showToast = useCallback((message, tone = "success", duration = 2800) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast({ id: Date.now(), message, tone });
    timerRef.current = setTimeout(() => {
      setToast(null);
    }, duration);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, dismiss }}>
      {children}
      {toast ? (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          onClick={dismiss}
          className="no-print animate-toast fixed bottom-[92px] left-1/2 z-50 flex w-[calc(100%-32px)] max-w-[390px] cursor-pointer items-center gap-2.5 rounded-[16px] px-4 py-3 text-[12px] font-semibold shadow-[0_14px_34px_rgba(11,18,32,0.22)]"
          style={{
            background:
              toast.tone === "error" ? "#991B1B" : toast.tone === "info" ? "#1E3A8A" : "#0B3D24",
            color: "#FFFFFF",
          }}
        >
          <ToastIcon tone={toast.tone} />
          <span className="flex-1 leading-snug">{toast.message}</span>
        </div>
      ) : null}
    </ToastContext.Provider>
  );
}

function ToastIcon({ tone }) {
  if (tone === "error") {
    return (
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/15">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
          <path d="M12 8v5M12 16.5v.5" strokeLinecap="round" />
        </svg>
      </span>
    );
  }
  if (tone === "info") {
    return (
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/15">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
          <path d="M12 11v6M12 7.5v.5" strokeLinecap="round" />
        </svg>
      </span>
    );
  }
  return (
    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#22C55E]/25 text-[#4ADE80]">
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6">
        <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
