import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppShell, Chip, BottomCta } from "../components/Shell";
import { account, stats, activeRfqs } from "../lib/data";
import { supabase } from "../lib/supabase";
import { countSupplierTerverifikasi } from "../lib/api";

const chipFor = (deadline) => {
  if (!deadline) return { chip: "Tanpa batas", tone: "gray" };

  const d = new Date(deadline);
  const days = Math.ceil((d - new Date()) / 86400000);

  if (Number.isNaN(days)) return { chip: "Tanpa batas", tone: "gray" };
  if (days < 0) return { chip: "Lewat batas", tone: "amber" };
  if (days === 0) return { chip: "Berakhir hari ini", tone: "amber" };

  return {
    chip: `Berakhir ${days} hari`,
    tone: days <= 2 ? "amber" : "blue",
  };
};

const initialsOf = (s) =>
  String(s || "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("") || "RF";

export default function DashboardBuyer() {
  const nav = useNavigate();

  // State modal peringatan RFQ
  const [showRfqWarning, setShowRfqWarning] = useState(false);

  // Data contoh hanya dipakai bila Supabase belum dikonfigurasi
  const [items, setItems] = useState(supabase ? [] : activeRfqs);
  const [loadingRfq, setLoadingRfq] = useState(Boolean(supabase));
  const [loadError, setLoadError] = useState("");

  // Membuka modal peringatan
  const handleBuatRfq = () => {
    setShowRfqWarning(true);
  };

  // Menutup modal dan menuju katalog
  const handleLihatKatalog = () => {
    setShowRfqWarning(false);
    nav("/katalog");
  };

  useEffect(() => {
    let alive = true;

    (async () => {
      if (!supabase) return;

      const { data, error } = await supabase
        .from("rfqs")
        .select("id, produk, qty_kg, satuan, deadline, created_at, quotes(count)")
        .order("created_at", { ascending: false })
        .limit(10);

      if (!alive) return;

      if (error) {
        setLoadError(error.message || "Gagal memuat daftar RFQ.");
        setLoadingRfq(false);
        return;
      }

      if (!data || data.length === 0) {
        setItems([]);
        setLoadingRfq(false);
        return;
      }

      const mapped = data.map((r) => {
        const n = r.quotes?.[0]?.count ?? 0;
        const c = chipFor(r.deadline);

        return {
          key: r.id,
          initial: initialsOf(r.produk),
          product: r.produk,
          detail: `${Number(r.qty_kg)} ${r.satuan} · ${n} penawaran masuk`,
          chip: c.chip,
          tone: c.tone,
          to: `/rfq/${r.id}/quotes`,
        };
      });

      setItems(mapped);
      setLoadingRfq(false);
    })();

    return () => {
      alive = false;
    };
  }, []);

  const [supplierCount, setSupplierCount] = useState(0);

  useEffect(() => {
    let alive = true;

    countSupplierTerverifikasi().then((n) => {
      if (alive) setSupplierCount(n);
    });

    return () => {
      alive = false;
    };
  }, []);

  return (
    <AppShell active="home" onNavigate={(p) => nav(p)}>
      <div className="px-6 pt-3">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[13px] font-medium text-muted">
              {account.greeting}
            </p>

            <h1 className="mt-1 text-[26px] font-extrabold tracking-tight text-ink">
              {account.company}
            </h1>
          </div>

          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#E6F7EC] text-[15px] font-extrabold text-brand-dark">
            {account.initial}
          </div>
        </div>

        <div
          className="mt-4 rounded-[20px] px-4 py-4 text-white"
          style={{
            background: "linear-gradient(135deg, #15803D 0%, #22C55E 100%)",
          }}
        >
          <p className="text-[12px] font-medium text-[#DCFCE7]">
            Plafon tempo tersedia
          </p>

          <p className="mt-1.5 text-[26px] font-extrabold tracking-tight">
            {account.credit}
          </p>

          <div className="mt-3 flex items-end justify-between gap-4">
            <p className="text-[11px] font-medium text-[#DCFCE7]/90">
              {account.creditUsed}
            </p>

            <span className="rounded-full bg-white/20 px-3 py-[6px] text-[10px] font-bold text-white">
              {account.creditStatus}
            </span>
          </div>
        </div>

        <div className="pt-1">
          <p className="text-[11px] font-medium leading-relaxed text-muted">
            Buyer tidak terkunci satu supplier. Harga per produk bisa berbeda
            per supplier — banding lewat RFQ.
          </p>
        </div>

        {/* Kartu statistik dashboard */}
        <div className="mt-3 grid grid-cols-3 gap-2.5">
          {stats.map((s) => (
            <button
              key={s.label}
              onClick={() => {
                if (s.label === "Buat RFQ") {
                  handleBuatRfq();
                } else {
                  nav(s.to);
                }
              }}
              className="rounded-[16px] border border-[#E6ECF2] bg-white px-3 py-3 text-left shadow-[0_1px_2px_rgba(15,23,42,0.03)] active:bg-mist"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-chip text-ink">
                <ActionIcon icon={s.icon} />
              </div>

              <p className="mt-3 text-[12.5px] font-bold text-ink">
                {s.label}
              </p>

              <p className="mt-0.5 text-[10.5px] font-medium text-muted">
                {s.label === "Katalog"
                  ? `${supplierCount || 0} supplier`
                  : s.sub}
              </p>
            </button>
          ))}
        </div>

        {/* Daftar RFQ aktif */}
        <div className="mt-5 flex items-center gap-2">
          <h2 className="text-[16px] font-extrabold text-ink">
            RFQ aktif
          </h2>

          <span className="inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-ink px-1.5 text-[10px] font-bold text-white">
            {items.length}
          </span>
        </div>

        <div className="mt-3 space-y-2.5">
          {loadingRfq ? (
            <p className="px-4 py-6 text-center text-[11.5px] font-medium text-muted">
              Memuat RFQ…
            </p>
          ) : loadError ? (
            <p className="rounded-[16px] border border-dashed border-red-200 bg-red-50 px-4 py-6 text-center text-[11.5px] font-semibold text-red-600">
              {loadError}
            </p>
          ) : items.length === 0 ? (
            <p className="rounded-[16px] border border-dashed border-[#D5DDE7] bg-[#F9FBFD] px-4 py-6 text-center text-[11.5px] font-medium text-muted">
              Belum ada RFQ. Pilih produk di Katalog untuk membuat RFQ.
            </p>
          ) : (
            items.map((r) => (
              <button
                key={r.key || r.product}
                onClick={() => nav(r.to)}
                className="flex w-full items-center gap-3 rounded-[16px] border border-[#E6ECF2] bg-white px-3.5 py-3 text-left shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-soft text-[12px] font-extrabold text-brand-dark">
                  {r.initial}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-bold leading-snug text-ink">
                    {r.product}
                  </p>

                  <p className="mt-1 text-[11.5px] font-medium leading-snug text-muted">
                    {r.detail}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <Chip tone={r.tone}>{r.chip}</Chip>

                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#8A97A8"
                    strokeWidth="2"
                  >
                    <path d="m9 6 6 6-6 6" />
                  </svg>
                </div>
              </button>
            ))
          )}
        </div>

        <div className="h-2" />
      </div>

      {/* Tombol Buat RFQ Baru */}
      <BottomCta onClick={handleBuatRfq}>
        Buat RFQ Baru
      </BottomCta>

      {/* Modal peringatan di dalam aplikasi */}
      {showRfqWarning && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 px-5"
          onClick={() => setShowRfqWarning(false)}
        >
          <div
            className="w-full max-w-[380px] rounded-[24px] bg-white p-6 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#FFF1D6] text-[30px]">
              🛍️
            </div>

            <h2 className="mt-5 text-[20px] font-extrabold text-[#263B30]">
              Pilih Produk Terlebih Dahulu
            </h2>

            <p className="mt-3 text-[13px] leading-relaxed text-[#68766E]">
              Untuk membuat permintaan penawaran (RFQ), silakan pilih produk
              yang ingin Anda beli melalui katalog terlebih dahulu.
            </p>

            <button
              onClick={handleLihatKatalog}
              className="mt-6 w-full rounded-xl bg-[#246B4A] px-4 py-3.5 text-[13px] font-bold text-white transition hover:bg-[#195638] active:scale-[0.98]"
            >
              Lihat Katalog Produk
            </button>

            <button
              onClick={() => setShowRfqWarning(false)}
              className="mt-3 w-full rounded-xl px-4 py-3 text-[13px] font-semibold text-[#68766E] transition hover:bg-gray-50"
            >
              Nanti Saja
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
}

function ActionIcon({ icon }) {
  const p = {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
  };

  if (icon === "doc")
    return (
      <svg {...p}>
        <path d="M7 3.5h7l4.5 4.5V20.5H7z" />
        <path d="M14 3.5V8h4.5M9.5 13h5M9.5 16.5h3.5" />
      </svg>
    );

  if (icon === "search")
    return (
      <svg {...p}>
        <circle cx="11" cy="11" r="6.5" />
        <path d="m16 16 4 4" />
      </svg>
    );

  return (
    <svg {...p}>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}
