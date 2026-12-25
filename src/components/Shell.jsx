import { useLocation } from "react-router-dom";

const NAV = [
  { id: "home", label: "Home", to: "/" },
  { id: "rfq", label: "RFQ", to: "/rfq/new" },
  { id: "order", label: "Order", to: "/orders" },
  { id: "akun", label: "Supplier", to: "/supplier" },
];

// Tab yang menyala ditentukan dari alamat halaman, bukan dari prop `active`.
// Katalog dan alur RFQ masuk tab RFQ, PO/Order masuk tab Order, panel supplier masuk tab Supplier.
function tabDariAlamat(pathname) {
  if (pathname === "/") return "home";
  if (pathname.startsWith("/katalog") || pathname.startsWith("/rfq")) return "rfq";
  if (pathname.startsWith("/po") || pathname.startsWith("/orders")) return "order";
  if (pathname.startsWith("/supplier")) return "akun";
  return null;
}

export function BrandMark({ size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="pp-mark" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#15803D" />
          <stop offset="100%" stopColor="#22C55E" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill="url(#pp-mark)" />
      <path d="M32 14L48 23V41L32 50L16 41V23L32 14Z" stroke="white" strokeWidth="3.4" strokeLinejoin="round" />
      <path
        d="M16 23L32 32L48 23M32 32V50"
        stroke="white"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity="0.9"
      />
    </svg>
  );
}

export function AppShell({ children, active = "home", onNavigate, hasCta = true }) {
  const { pathname } = useLocation();
  const tabAktif = tabDariAlamat(pathname) ?? active;

  return (
    <div className="sm:py-5">
      <div className="print-shell relative mx-auto flex min-h-screen w-full max-w-[430px] flex-col bg-white sm:min-h-[calc(100vh-2.5rem)] sm:overflow-x-clip sm:rounded-[30px] sm:shadow-[0_24px_64px_rgba(11,18,32,0.12)] sm:ring-1 sm:ring-slate-900/[0.06]">
        <main className={`animate-page flex-1 ${hasCta ? "pb-[180px]" : "pb-[96px]"}`}>{children}</main>

        <nav
          aria-label="Navigasi utama"
          className="no-print fixed bottom-0 left-1/2 z-30 w-full max-w-[430px] -translate-x-1/2 border-t border-line/90 bg-white/95 backdrop-blur-md sm:rounded-b-[30px]"
        >
          <div className="flex items-center justify-around px-2 pt-2 pb-[max(0.6rem,env(safe-area-inset-bottom))]">
            {NAV.map((n) => {
              const on = n.id === tabAktif;
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => onNavigate && onNavigate(n.to)}
                  aria-current={on ? "page" : undefined}
                  className="group relative flex w-[82px] flex-col items-center gap-1 rounded-[14px] py-1.5 transition-all hover:bg-mist/80 active:scale-[0.96]"
                >
                  <span
                    className={`flex h-7 w-11 items-center justify-center rounded-full transition-all duration-200 ${
                      on ? "bg-soft text-brand" : "text-muted group-hover:text-body"
                    }`}
                  >
                    <NavIcon id={n.id} active={on} />
                  </span>
                  <span
                    className={`text-[10.5px] leading-none tracking-tight transition-colors ${
                      on ? "font-bold text-brand-dark" : "font-semibold text-muted group-hover:text-body"
                    }`}
                  >
                    {n.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}

function NavIcon({ id, active }) {
  const strokeWidth = active ? 2.1 : 1.75;
  if (id === "home") {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill={active ? "currentColor" : "none"} stroke="currentColor" strokeWidth={strokeWidth}>
        <path d="M3.5 10.8 12 3.8l8.5 7v9.2a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1z" strokeLinejoin="round" />
      </svg>
    );
  }
  if (id === "rfq") {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth}>
        <path d="M6.5 3.5h7l5 5v12a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-16a1 1 0 0 1 1-1z" strokeLinejoin="round" />
        <path d="M13.5 3.5v5h5M9 13.5h6M9 17h4" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === "order") {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth}>
        <path d="M5 8h14l-1 12.5H6z" strokeLinejoin="round" />
        <path d="M9 8V6a3 3 0 0 1 6 0v2" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth}>
      <path d="M3 20.5h18M5 20.5V8.5l7-4.5 7 4.5v12" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9.5 20.5v-5h5v5" strokeLinejoin="round" />
    </svg>
  );
}

export function ScreenHeader({ title, subtitle, back, onBack, right }) {
  return (
    <header className="sticky top-0 z-20 flex items-center gap-3 bg-white/92 px-5 pt-4 pb-3 backdrop-blur-md sm:rounded-t-[30px]">
      {back ? (
        <button
          type="button"
          onClick={onBack}
          aria-label="Kembali"
          className="no-print flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-chip text-ink transition-all hover:bg-slate-200/80 active:scale-95"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M14.5 19 7.5 12l7-7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      ) : null}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-[18px] font-extrabold tracking-tight text-ink">{title}</h1>
        {subtitle ? <p className="truncate text-[11px] font-medium text-muted">{subtitle}</p> : null}
      </div>
      {right ? <div className="no-print shrink-0">{right}</div> : null}
    </header>
  );
}

export function Chip({ children, tone = "green", dot = false, className = "" }) {
  const tones = {
    green: "bg-soft text-brand-dark",
    amber: "bg-amber-soft text-amber",
    blue: "bg-blue-soft text-blue-dark",
    gray: "bg-chip text-body",
    red: "bg-red-soft text-red",
    white: "bg-white/95 text-brand-dark shadow-xs",
    ghost: "bg-white/20 text-white",
  };
  const dotColors = {
    green: "bg-brand",
    amber: "bg-amber-500",
    blue: "bg-blue",
    gray: "bg-slate-400",
    red: "bg-red",
    white: "bg-brand",
    ghost: "bg-white",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-[5px] text-[10.5px] font-bold leading-none ${
        tones[tone] || tones.gray
      } ${className}`}
    >
      {dot ? <span className={`h-1.5 w-1.5 rounded-full ${dotColors[tone] || dotColors.gray}`} /> : null}
      {children}
    </span>
  );
}

export function PrimaryButton({ children, onClick, sub, hint, disabled, loading = false, variant = "brand" }) {
  const styles =
    variant === "dark"
      ? "bg-ink text-white shadow-[0_10px_24px_-6px_rgba(11,18,32,0.32)] hover:bg-slate-800"
      : "bg-gradient-to-r from-brand-dark via-brand to-[#22C55E] text-white shadow-[0_10px_24px_-6px_rgba(22,163,74,0.42)] hover:brightness-[1.03]";

  return (
    <div className="space-y-1.5">
      <button
        type="button"
        onClick={onClick}
        disabled={disabled || loading}
        className={`flex w-full flex-col items-center justify-center rounded-[16px] px-5 py-[14px] text-center transition-all duration-150 active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none ${styles}`}
      >
        <span className="flex items-center justify-center gap-2 text-[13.5px] font-extrabold tracking-tight">
          {loading ? <Spinner /> : null}
          {children}
        </span>
        {hint ? <span className="mt-0.5 text-[10.5px] font-semibold text-emerald-100">{hint}</span> : null}
      </button>
      {sub ? <p className="text-center text-[10.5px] font-medium text-muted">{sub}</p> : null}
    </div>
  );
}

function Spinner() {
  return (
    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.3" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function BottomCta({ children, onClick, sub, hint, disabled, loading = false, secondary }) {
  return (
    <div className="no-print fixed bottom-[72px] left-1/2 z-20 w-full max-w-[430px] -translate-x-1/2 border-t border-line/80 bg-white/95 px-5 pt-2.5 pb-3 backdrop-blur-md">
      <PrimaryButton onClick={onClick} sub={sub} hint={hint} disabled={disabled} loading={loading}>
        {children}
      </PrimaryButton>
      {secondary ? <div className="mt-2">{secondary}</div> : null}
    </div>
  );
}

export function Skeleton({ className = "" }) {
  return <div className={`skeleton-shimmer rounded-[14px] ${className}`} aria-hidden="true" />;
}

export function EmptyState({ icon, title, description, actionLabel, onAction, secondaryLabel, onSecondary }) {
  return (
    <div className="rounded-[20px] border border-dashed border-[#D3DCE6] bg-mist/80 px-5 py-8 text-center">
      {icon ? (
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-[16px] bg-white text-brand-dark shadow-xs ring-1 ring-line">
          {icon}
        </div>
      ) : null}
      <p className="text-[13.5px] font-extrabold text-ink">{title}</p>
      {description ? (
        <p className="mx-auto mt-1.5 max-w-[270px] text-[11.5px] font-medium leading-relaxed text-muted">
          {description}
        </p>
      ) : null}
      {actionLabel || secondaryLabel ? (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {actionLabel && onAction ? (
            <button
              type="button"
              onClick={onAction}
              className="inline-flex items-center justify-center rounded-full bg-brand px-5 py-2.5 text-[12px] font-bold text-white shadow-sm transition-all hover:bg-brand-dark active:scale-95"
            >
              {actionLabel}
            </button>
          ) : null}
          {secondaryLabel && onSecondary ? (
            <button
              type="button"
              onClick={onSecondary}
              className="inline-flex items-center justify-center rounded-full border border-line bg-white px-5 py-2.5 text-[12px] font-bold text-brand-dark transition-colors hover:bg-soft/60 active:scale-95"
            >
              {secondaryLabel}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function VerifiedBadge({ label = "Terverifikasi", compact = false }) {
  return (
    <span className="inline-flex items-center gap-1 text-brand-dark">
      <svg width={compact ? 11 : 13} height={compact ? 11 : 13} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
        <path d="M12 3 20 6v5c0 5-3.5 7.5-8 9-4.5-1.5-8-4-8-9V6l8-3Z" strokeLinejoin="round" />
        <path d="m9 12 2 2 4-5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className={compact ? "text-[10px] font-bold" : "text-[11px] font-semibold"}>{label}</span>
    </span>
  );
}
