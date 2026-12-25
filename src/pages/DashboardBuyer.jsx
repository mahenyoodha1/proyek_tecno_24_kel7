import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppShell, BrandMark, Chip, BottomCta, Skeleton, EmptyState } from "../components/Shell";
import { BottomSheet } from "../components/Modal";
import { account, activeRfqs } from "../lib/data";
import { supabase } from "../lib/supabase";
import { countSupplierTerverifikasi, listPurchaseOrders, rupiah, angka } from "../lib/api";

const CREDIT_LIMIT = 180_000_000;

const chipFor = (deadline, status) => {
  if (status === "selesai") return { chip: "PO Terbit", tone: "green", dot: true };
  if (!deadline) return { chip: "Tanpa batas", tone: "gray", dot: false };

  const d = new Date(deadline);
  const days = Math.ceil((d - new Date()) / 86400000);

  if (Number.isNaN(days)) return { chip: "Tanpa batas", tone: "gray", dot: false };
  if (days < 0) return { chip: "Lewat batas", tone: "red", dot: true };
  if (days === 0) return { chip: "Hari ini", tone: "amber", dot: true };

  return {
    chip: `${days} hr lagi`,
    tone: days <= 2 ? "amber" : "blue",
    dot: true,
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

  const [showRfqWarning, setShowRfqWarning] = useState(false);
  const [showAccount, setShowAccount] = useState(false);
  const [tab, setTab] = useState("semua");

  const [items, setItems] = useState(supabase ? [] : activeRfqs);
  const [loadingRfq, setLoadingRfq] = useState(Boolean(supabase));
  const [loadError, setLoadError] = useState("");
  const [supplierCount, setSupplierCount] = useState(0);
  const [poList, setPoList] = useState([]);

  useEffect(() => {
    let alive = true;

    (async () => {
      if (!supabase) return;

      const [rfqRes, suppCount, poRes] = await Promise.all([
        supabase
          .from("rfqs")
          .select("id, produk, qty_kg, satuan, deadline, status, kota_kirim, created_at, quotes(count)")
          .order("created_at", { ascending: false })
          .limit(20),
        countSupplierTerverifikasi(),
        listPurchaseOrders(),
      ]);

      if (!alive) return;

      setSupplierCount(suppCount);
      if (poRes.data) setPoList(poRes.data);

      if (rfqRes.error) {
        setLoadError(rfqRes.error.message || "Gagal memuat daftar RFQ.");
        setLoadingRfq(false);
        return;
      }

      const mapped = (rfqRes.data || []).map((r) => {
        const n = r.quotes?.[0]?.count ?? 0;
        const c = chipFor(r.deadline, r.status);
        return {
          key: r.id,
          initial: initialsOf(r.produk),
          product: r.produk,
          qtyText: `${angka(r.qty_kg)} ${r.satuan || "kg"}`,
          city: r.kota_kirim || "",
          quoteCount: n,
          status: r.status || "terkirim",
          chip: c.chip,
          tone: c.tone,
          dot: c.dot,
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

  const creditUsedValue = useMemo(() => {
    return poList
      .filter((p) => p.status !== "draft")
      .reduce((sum, p) => sum + Number(p.quotes?.total || 0), 0);
  }, [poList]);

  const creditAvailable = Math.max(0, CREDIT_LIMIT - creditUsedValue);
  const creditPct = Math.min(100, Math.round((creditUsedValue / CREDIT_LIMIT) * 100));
  const creditAvailPct = 100 - creditPct;

  const filteredItems = useMemo(() => {
    if (tab === "aktif") return items.filter((r) => r.status !== "selesai");
    if (tab === "selesai") return items.filter((r) => r.status === "selesai");
    return items;
  }, [items, tab]);

  const activeCount = useMemo(() => items.filter((r) => r.status !== "selesai").length, [items]);

  const quickActions = [
    {
      label: "Buat RFQ",
      sub: "Broadcast cepat",
      icon: "doc",
      tint: "bg-soft text-brand-dark",
      onClick: () => setShowRfqWarning(true),
    },
    {
      label: "Katalog",
      sub: `${supplierCount || 0} supplier`,
      icon: "search",
      tint: "bg-blue-soft text-blue-dark",
      onClick: () => nav("/katalog"),
    },
    {
      label: "Riwayat PO",
      sub: `${poList.length} pesanan`,
      icon: "clock",
      tint: "bg-amber-soft text-amber",
      onClick: () => nav("/orders"),
    },
  ];

  return (
    <AppShell active="home" onNavigate={(p) => nav(p)} hasCta>
      <div className="px-5 pt-4">
        {/* Top brand bar */}
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-2 rounded-full bg-mist px-2.5 py-1.5 ring-1 ring-line">
            <BrandMark size={20} />
            <span className="text-[11.5px] font-extrabold tracking-tight text-ink">Pasok Prima</span>
            <span className="rounded-full bg-soft px-1.5 py-0.5 text-[9px] font-bold text-brand-dark">Buyer</span>
          </div>

          <button
            type="button"
            onClick={() => setShowAccount(true)}
            aria-label="Profil akun buyer"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-soft text-[13px] font-extrabold text-brand-dark ring-1 ring-brand/15 transition-all hover:bg-emerald-100 active:scale-95"
          >
            {account.initial}
          </button>
        </div>

        {/* Greeting & Company */}
        <div className="mt-4">
          <p className="text-[12.5px] font-semibold text-muted">{account.greeting}</p>
          <h1 className="mt-0.5 text-[24px] font-extrabold tracking-tight text-ink">{account.company}</h1>
        </div>

        {/* Plafon Tempo Card */}
        <button
          type="button"
          onClick={() => setShowAccount(true)}
          className="relative mt-4 block w-full overflow-hidden rounded-[22px] p-5 text-left text-white shadow-[0_14px_32px_-10px_rgba(21,128,61,0.45)] transition-transform active:scale-[0.99]"
          style={{
            background: "linear-gradient(135deg, #0E6235 0%, #15803D 48%, #22C55E 100%)",
          }}
        >
          <div className="pointer-events-none absolute -top-10 -right-10 h-36 w-36 rounded-full border-[18px] border-white/10" />
          <div className="pointer-events-none absolute -bottom-12 right-12 h-28 w-28 rounded-full bg-white/[0.07]" />

          <div className="relative flex items-center justify-between gap-3">
            <span className="text-[11.5px] font-semibold text-emerald-100">Plafon tempo tersedia</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/18 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
              {creditPct < 80 ? "Limit aman" : "Mendekati batas"}
            </span>
          </div>

          <p className="tnum relative mt-2 text-[27px] font-extrabold tracking-tight leading-none">
            {rupiah(creditAvailable)}
          </p>

          {/* Utilization progress bar */}
          <div className="relative mt-4">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/20">
              <div
                className="h-full rounded-full bg-white/90 transition-all duration-500"
                style={{ width: `${Math.max(4, creditAvailPct)}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-[10.5px] font-medium text-emerald-100/95">
              <span className="tnum">Terpakai {rupiah(creditUsedValue)}</span>
              <span className="tnum font-bold">{creditAvailPct}% tersedia</span>
            </div>
          </div>
        </button>

        {/* Subtle transparency hint */}
        <div className="mt-3 flex items-start gap-2 rounded-[14px] bg-mist px-3.5 py-2.5 ring-1 ring-line/70">
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#15803D"
            strokeWidth="2"
            className="mt-0.5 shrink-0"
          >
            <path d="M12 3 20 6v5c0 5-3.5 7.5-8 9-4.5-1.5-8-4-8-9V6l8-3Z" strokeLinejoin="round" />
            <path d="m9 12 2 2 4-5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <p className="text-[11px] font-medium leading-relaxed text-body">
            Harga katalog bersifat <b className="font-bold text-ink">privat per akun</b>. Bandingkan TCO dari banyak supplier lewat satu RFQ.
          </p>
        </div>

        {/* Quick Actions */}
        <div className="mt-4 grid grid-cols-3 gap-2.5">
          {quickActions.map((s) => (
            <button
              key={s.label}
              type="button"
              onClick={s.onClick}
              className="group rounded-[18px] border border-line bg-white p-3.5 text-left shadow-[0_2px_8px_rgba(11,18,32,0.03)] transition-all duration-150 hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-[0_8px_20px_rgba(11,18,32,0.06)] active:scale-[0.98]"
            >
              <div className={`flex h-9 w-9 items-center justify-center rounded-[12px] transition-transform group-hover:scale-105 ${s.tint}`}>
                <ActionIcon icon={s.icon} />
              </div>
              <p className="mt-3 text-[12.5px] font-extrabold tracking-tight text-ink">{s.label}</p>
              <p className="mt-0.5 truncate text-[10.5px] font-medium text-muted">{s.sub}</p>
            </button>
          ))}
        </div>

        {/* RFQ Section Header + Tabs */}
        <div className="mt-6 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-[16px] font-extrabold tracking-tight text-ink">Daftar RFQ</h2>
            <span className="tnum inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-ink px-1.5 text-[10px] font-bold text-white">
              {items.length}
            </span>
          </div>

          <div className="inline-flex rounded-full bg-chip p-0.5">
            {[
              { id: "semua", label: "Semua" },
              { id: "aktif", label: `Aktif${activeCount ? ` (${activeCount})` : ""}` },
              { id: "selesai", label: "Selesai" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-full px-2.5 py-1 text-[10.5px] font-bold transition-all ${
                  tab === t.id ? "bg-white text-ink shadow-xs" : "text-muted hover:text-body"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* RFQ List */}
        <div className="mt-3 space-y-2.5">
          {loadingRfq ? (
            <>
              <Skeleton className="h-[76px] w-full rounded-[18px]" />
              <Skeleton className="h-[76px] w-full rounded-[18px]" />
            </>
          ) : loadError ? (
            <div className="rounded-[18px] border border-red/20 bg-red-soft px-4 py-5 text-center">
              <p className="text-[12px] font-bold text-red">{loadError}</p>
            </div>
          ) : filteredItems.length === 0 ? (
            <EmptyState
              icon={
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                  <path d="M7 3.5h7l4.5 4.5V20.5H7z" strokeLinejoin="round" />
                  <path d="M14 3.5V8h4.5M9.5 13h5M9.5 16.5h3.5" strokeLinecap="round" />
                </svg>
              }
              title={items.length === 0 ? "Belum ada RFQ dibuat" : "Tidak ada RFQ pada filter ini"}
              description={
                items.length === 0
                  ? "Pilih produk dari katalog untuk broadcast permintaan penawaran ke supplier terverifikasi."
                  : "Ubah filter di atas untuk melihat daftar RFQ lainnya."
              }
              actionLabel={items.length === 0 ? "Buka Katalog Produk" : "Tampilkan Semua"}
              onAction={() => (items.length === 0 ? nav("/katalog") : setTab("semua"))}
            />
          ) : (
            filteredItems.map((r) => (
              <button
                key={r.key || r.product}
                type="button"
                onClick={() => nav(r.to)}
                className="group flex w-full items-center gap-3 rounded-[18px] border border-line bg-white px-3.5 py-3.5 text-left shadow-[0_2px_6px_rgba(11,18,32,0.025)] transition-all hover:border-brand/35 hover:shadow-[0_6px_18px_rgba(11,18,32,0.06)] active:scale-[0.99]"
              >
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] text-[12.5px] font-extrabold ${
                    r.status === "selesai" ? "bg-soft text-brand-dark" : "bg-blue-soft text-blue-dark"
                  }`}
                >
                  {r.initial}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-bold leading-snug text-ink">{r.product}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium text-muted">
                    <span className="tnum font-semibold text-body">{r.qtyText || r.detail}</span>
                    {r.qtyText ? (
                      <>
                        <span>·</span>
                        <span className={r.quoteCount > 0 ? "font-bold text-brand-dark" : "text-muted"}>
                          {r.quoteCount > 0 ? `${r.quoteCount} penawaran` : "Menunggu penawaran"}
                        </span>
                      </>
                    ) : null}
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <Chip tone={r.tone} dot={r.dot}>
                    {r.chip}
                  </Chip>
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#8A97A8"
                    strokeWidth="2"
                    className="transition-transform group-hover:translate-x-0.5"
                  >
                    <path d="m9 6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      <BottomCta onClick={() => setShowRfqWarning(true)}>Buat RFQ Baru</BottomCta>

      {/* Modal Pilih Produk Terlebih Dahulu */}
      <BottomSheet
        open={showRfqWarning}
        onClose={() => setShowRfqWarning(false)}
        title="Pilih Produk Terlebih Dahulu"
        subtitle="Alur RFQ-first Pasok Prima"
      >
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[18px] bg-soft text-brand-dark ring-1 ring-brand/15">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
              <path d="M4 7.5 12 3l8 4.5-8 4.5L4 7.5Z" strokeLinejoin="round" />
              <path d="M4 7.5V16.5L12 21l8-4.5V7.5M12 12v9" strokeLinejoin="round" />
            </svg>
          </div>
          <p className="mx-auto mt-3.5 max-w-[300px] text-[12.5px] font-medium leading-relaxed text-body">
            Pilih stok bahan baku di <b className="font-bold text-ink">Katalog</b> terlebih dahulu, lalu broadcast satu RFQ ke seluruh supplier terverifikasi.
          </p>
          <div className="mt-5 space-y-2.5">
            <button
              type="button"
              onClick={() => {
                setShowRfqWarning(false);
                nav("/katalog");
              }}
              className="w-full rounded-[15px] bg-gradient-to-r from-brand-dark to-brand px-4 py-3.5 text-[13px] font-extrabold text-white shadow-[0_8px_20px_-6px_rgba(22,163,74,0.4)] transition-all active:scale-[0.98]"
            >
              Lihat Katalog Produk
            </button>
            <button
              type="button"
              onClick={() => setShowRfqWarning(false)}
              className="w-full rounded-[15px] bg-chip px-4 py-3 text-[12.5px] font-bold text-body transition-colors hover:bg-slate-200/70"
            >
              Nanti Saja
            </button>
          </div>
        </div>
      </BottomSheet>

      {/* Account & Plafon Detail Sheet */}
      <BottomSheet
        open={showAccount}
        onClose={() => setShowAccount(false)}
        title={account.company}
        subtitle={`${account.greeting} · Akun Buyer Terverifikasi`}
      >
        <div className="space-y-3">
          <div className="rounded-[18px] bg-mist p-4 ring-1 ring-line">
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-medium text-muted">Total Plafon Tempo</span>
              <span className="tnum font-extrabold text-ink">{rupiah(CREDIT_LIMIT)}</span>
            </div>
            <div className="my-2.5 h-px bg-line" />
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-medium text-muted">Terpakai (PO Aktif)</span>
              <span className="tnum font-bold text-body">{rupiah(creditUsedValue)}</span>
            </div>
            <div className="my-2.5 h-px bg-line" />
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-medium text-muted">Sisa Plafon Tersedia</span>
              <span className="tnum font-extrabold text-brand-dark">{rupiah(creditAvailable)}</span>
            </div>
          </div>

          <div className="rounded-[16px] bg-soft px-4 py-3 text-[11.5px] font-medium leading-relaxed text-deep">
            <p className="font-bold text-brand-dark">Kota Pengiriman Default: {account.city}</p>
            <p className="mt-1 text-deep/80">
              Mode demo 1 akun aktif. Anda juga bisa mencoba sisi penjual kapan saja lewat tab Supplier.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setShowAccount(false);
              nav("/supplier");
            }}
            className="w-full rounded-[14px] border border-line bg-white py-3 text-[12.5px] font-bold text-ink transition-colors hover:bg-mist"
          >
            Buka Panel Supplier →
          </button>
        </div>
      </BottomSheet>
    </AppShell>
  );
}

function ActionIcon({ icon }) {
  const p = {
    width: 19,
    height: 19,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
  };

  if (icon === "doc") {
    return (
      <svg {...p}>
        <path d="M7 3.5h7l4.5 4.5V20.5H7z" strokeLinejoin="round" />
        <path d="M14 3.5V8h4.5M9.5 13h5M9.5 16.5h3.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (icon === "search") {
    return (
      <svg {...p}>
        <circle cx="11" cy="11" r="6.5" />
        <path d="m16 16 4 4" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg {...p}>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 7.5V12l3 2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
