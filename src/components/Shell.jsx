import { useLocation } from "react-router-dom";

export function StatusBar() {
  return (
    <div className="relative flex items-center justify-between px-6 pt-4 pb-1">
      <span className="text-[13px] font-bold text-ink tracking-tight">9:41</span>
      <span className="absolute left-1/2 top-2 h-[26px] w-[95px] -translate-x-1/2 rounded-full bg-ink" />
      <div className="flex items-center gap-1.5">
        <span className="flex items-end gap-[2px]">
          <i className="block w-[3px] h-[4px] rounded-[1px] bg-ink" />
          <i className="block w-[3px] h-[7px] rounded-[1px] bg-ink" />
          <i className="block w-[3px] h-[10px] rounded-[1px] bg-ink" />
          <i className="block w-[3px] h-[13px] rounded-[1px] bg-ink" />
        </span>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#0B1220" strokeWidth="2">
          <path d="M2 8.8a15 15 0 0 1 20 0M5.5 12.5a10 10 0 0 1 13 0M9 16a5 5 0 0 1 6 0" />
          <circle cx="12" cy="19.5" r="1" fill="#0B1220" />
        </svg>
        <span className="relative flex items-center">
          <span className="inline-block h-[12px] w-[24px] rounded-[3px] border border-ink/35 relative">
            <span className="absolute inset-[2px] right-[4px] rounded-[1px] bg-ink" />
          </span>
          <span className="ml-[1px] inline-block h-[4px] w-[2px] rounded-r-sm bg-ink/50" />
        </span>
      </div>
    </div>
  );
}

const NAV = [
  { id: "home", label: "Home", to: "/" },
  { id: "rfq", label: "RFQ", to: "/rfq/new" },
  { id: "order", label: "Order", to: "/po/confirm" },
  { id: "akun", label: "Supplier", to: "/supplier" },
];

// Tab yang menyala ditentukan dari alamat halaman, bukan dari prop `active`.
// Katalog dan alur RFQ masuk tab RFQ, PO masuk tab Order, panel supplier masuk tab Supplier.
function tabDariAlamat(pathname) {
  if (pathname === "/") return "home";
  if (pathname.startsWith("/katalog") || pathname.startsWith("/rfq")) return "rfq";
  if (pathname.startsWith("/po")) return "order";
  if (pathname.startsWith("/supplier")) return "akun";
  return null;
}

export function AppShell({ children, active = "home", onNavigate }) {
  const { pathname } = useLocation();
  const tabAktif = tabDariAlamat(pathname) ?? active;
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[390px] flex-col bg-white">
      <StatusBar />
      <main className="flex-1 pb-[186px]">{children}</main>
      <nav className="fixed bottom-0 left-1/2 z-20 w-full max-w-[390px] -translate-x-1/2 border-t border-[#E6ECF2] bg-white pt-2">
        <div className="flex items-start justify-around px-2">
          {NAV.map((n) => {
            const on = n.id === tabAktif;
            return (
              <button
                key={n.id}
                onClick={() => onNavigate && onNavigate(n.to)}
                aria-current={on ? "page" : undefined}
                className="flex w-[76px] flex-col items-center gap-[3px] py-1"
              >
                <NavIcon id={n.id} active={on} />
                <span className={`text-[10px] leading-none ${on ? "font-bold text-brand" : "font-medium text-muted"}`}>
                  {n.label}
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex justify-center pt-2 pb-1">
          <span className="h-[5px] w-[98px] rounded-full bg-ink/20" />
        </div>
      </nav>
    </div>
  );
}

function NavIcon({ id, active }) {
  const c = active ? "#16A34A" : "#8A97A8";
  const fill = active ? "#16A34A" : "none";
  if (id === "home")
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill={active ? c : "none"} stroke={c} strokeWidth="1.7">
        <path d="M3.5 10.8 12 3.8l8.5 7v9.2a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1z" />
      </svg>
    );
  if (id === "rfq")
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7">
        <path d="M6.5 3.5h7l5 5v12a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-16a1 1 0 0 1 1-1z" />
        <path d="M13.5 3.5v5h5M9 13.5h6M9 17h4" />
      </svg>
    );
  if (id === "order")
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7">
        <path d="M5 8h14l-1 12.5H6z" />
        <path d="M9 8V6a3 3 0 0 1 6 0v2" />
      </svg>
    );
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7">
      <circle cx="12" cy="8" r="3.6" />
      <path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" />
    </svg>
  );
}

export function ScreenHeader({ title, back, onBack, right }) {
  return (
    <div className="flex items-center gap-3 px-6 pt-3 pb-4">
      {back ? (
        <button
          onClick={onBack}
          aria-label="Kembali"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-chip text-ink"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M14.5 19 7.5 12l7-7" />
          </svg>
        </button>
      ) : null}
      <h1 className="flex-1 truncate text-[18px] font-extrabold tracking-tight text-ink">{title}</h1>
      {right}
    </div>
  );
}

export function Chip({ children, tone = "green" }) {
  const tones = {
    green: "bg-soft text-brand-dark",
    amber: "bg-amber-soft text-amber",
    blue: "bg-blue-soft text-blue-dark",
    gray: "bg-chip text-muted",
    white: "bg-white text-brand-dark",
    ghost: "bg-white/90 text-white",
  };
  return (
    <span className={`inline-flex items-center rounded-full px-[10px] py-[5px] text-[10.5px] font-semibold ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function PrimaryButton({ children, onClick, sub, disabled }) {
  return (
    <div className="space-y-1">
      <button
        onClick={onClick}
        disabled={disabled}
        className="w-full rounded-[16px] bg-brand px-5 py-[15px] text-[13.5px] font-bold text-white active:opacity-90 disabled:opacity-50"
      >
        {children}
      </button>
      {sub ? <p className="text-center text-[10.5px] font-medium text-muted">{sub}</p> : null}
    </div>
  );
}

// CTA yang tetap menempel di atas bottom nav (nav tinggi ± 86px)
export function BottomCta({ children, onClick, sub, disabled }) {
  return (
    <div className="fixed bottom-[86px] left-1/2 z-10 w-full max-w-[390px] -translate-x-1/2 bg-white px-6 pb-3 pt-2">
      <div className="h-px w-full bg-[#EEF2F6] absolute -top-0 left-0" />
      <PrimaryButton onClick={onClick} sub={sub} disabled={disabled}>
        {children}
      </PrimaryButton>
    </div>
  );
}
