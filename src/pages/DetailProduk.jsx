import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AppShell, ScreenHeader, Chip, BottomCta, Skeleton, EmptyState, VerifiedBadge } from "../components/Shell";
import { product as fallback } from "../lib/data";
import { getProduk, rupiah, angka, terminLabel } from "../lib/api";
import { useToast } from "../lib/toast";

const toView = (p) => {
  const supplierStatus = p.suppliers?.status_verifikasi;
  const satuan = p.satuan || "kg";

  return {
    id: p.id,
    name: p.nama || "Produk tanpa nama",
    variant: [p.grade, p.kemasan].filter(Boolean).join(" · ") || "Spesifikasi standar",
    grade: p.grade || "Standar",
    stokNum: Number(p.stok) || 0,
    stock: `${angka(p.stok)} ${satuan} tersedia`,
    stockValue: `${angka(p.stok)} ${satuan}`,
    location: p.lokasi || "Lokasi gudang belum diisi",
    supplier: p.suppliers?.nama || "Supplier",
    nib: p.suppliers?.nib || "",
    verified: supplierStatus === "terverifikasi" ? "NIB & NPWP terverifikasi" : "Belum terverifikasi",
    isVerified: supplierStatus === "terverifikasi",
    hargaNum: Number(p.harga) || 0,
    moqNum: Number(p.moq) || 1,
    satuan,
    price: rupiah(p.harga),
    unit: `/ ${satuan}`,
    term: terminLabel(p.termin_hari),
    note: `MOQ ${angka(p.moq)} ${satuan} · lead ${angka(p.lead_hari)} hari`,
    moq: `${angka(p.moq)} ${satuan}`,
    lead: `${angka(p.lead_hari)} hari`,
    packaging: p.kemasan || "—",
    termin: terminLabel(p.termin_hari),
    catatan: p.catatan || "",
  };
};

const fallbackView = {
  ...fallback,
  stokNum: 3500,
  hargaNum: fallback.pricePerKg || 14200,
  moqNum: 100,
  satuan: "kg",
  isVerified: true,
  termin: fallback.term || "30 hari",
};

export default function DetailProduk() {
  const nav = useNavigate();
  const { produkId } = useParams();
  const { showToast } = useToast();

  const [state, setState] = useState({
    data: produkId ? null : fallbackView,
    loading: Boolean(produkId),
    error: "",
  });
  const [simQty, setSimQty] = useState(null);

  useEffect(() => {
    if (!produkId) return;

    let alive = true;
    (async () => {
      try {
        const { data: row, error: e } = await getProduk(produkId);
        if (!alive) return;
        if (e) {
          setState({ data: null, loading: false, error: e.message || "Gagal mengambil detail produk." });
        } else if (!row) {
          setState({ data: null, loading: false, error: "Produk tidak ditemukan atau sudah dihapus." });
        } else {
          setState({ data: toView(row), loading: false, error: "" });
        }
      } catch (err) {
        if (!alive) return;
        setState({ data: null, loading: false, error: err.message || "Terjadi kesalahan saat mengambil produk." });
      }
    })();

    return () => {
      alive = false;
    };
  }, [produkId]);

  const { data: p, loading, error } = state;

  async function salinRingkasan() {
    if (!p) return;
    const text = `${p.name} (${p.grade}) — ${p.supplier}\nHarga akun: ${p.price} ${p.unit} | ${p.term} | MOQ ${p.moq} | Lead ${p.lead}`;
    try {
      await navigator.clipboard.writeText(text);
      showToast("Ringkasan produk disalin ke clipboard");
    } catch {
      showToast("Gagal menyalin ringkasan", "error");
    }
  }

  if (loading) {
    return (
      <AppShell active="rfq" onNavigate={(path) => nav(path)} hasCta={false}>
        <ScreenHeader title="Detail Produk" back onBack={() => nav("/katalog")} />
        <div className="space-y-3.5 px-5">
          <Skeleton className="h-[164px] w-full rounded-[22px]" />
          <Skeleton className="h-7 w-2/3" />
          <Skeleton className="h-[112px] w-full rounded-[20px]" />
          <div className="grid grid-cols-3 gap-2.5">
            <Skeleton className="h-[88px] rounded-[16px]" />
            <Skeleton className="h-[88px] rounded-[16px]" />
            <Skeleton className="h-[88px] rounded-[16px]" />
          </div>
        </div>
      </AppShell>
    );
  }

  if (error || !p) {
    return (
      <AppShell active="rfq" onNavigate={(path) => nav(path)} hasCta={false}>
        <ScreenHeader title="Detail Produk" back onBack={() => nav("/katalog")} />
        <div className="px-5 pt-2">
          <EmptyState
            title="Produk tidak tersedia"
            description={error || "Detail produk tidak ditemukan atau sudah dihapus."}
            actionLabel="Kembali ke Katalog"
            onAction={() => nav("/katalog")}
          />
        </div>
      </AppShell>
    );
  }

  const presets =
    p.satuan === "kL"
      ? [Math.max(1, p.moqNum), Math.max(5, p.moqNum * 2), Math.max(10, p.moqNum * 5)]
      : [Math.max(100, p.moqNum), Math.max(500, p.moqNum * 2), Math.max(1000, p.moqNum * 5)];
  const uniquePresets = [...new Set(presets)];
  const activeSimQty = simQty ?? uniquePresets[0];
  const simTotal = Math.round(activeSimQty * p.hargaNum);

  return (
    <AppShell active="rfq" onNavigate={(path) => nav(path)} hasCta>
      <ScreenHeader
        title="Detail Produk"
        back
        onBack={() => nav("/katalog")}
        right={
          <button
            type="button"
            aria-label="Salin ringkasan produk"
            onClick={salinRingkasan}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-chip text-ink transition-colors hover:bg-slate-200/80 active:scale-95"
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="18" cy="5" r="3" />
              <circle cx="6" cy="12" r="3" />
              <circle cx="18" cy="19" r="3" />
              <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
            </svg>
          </button>
        }
      />

      <div className="px-5">
        {/* Hero stock banner */}
        <div
          className="relative overflow-hidden rounded-[22px] p-5"
          style={{
            background: "linear-gradient(135deg, #E7F9EE 0%, #C6F0D8 55%, #A7E7C4 100%)",
          }}
        >
          <div className="pointer-events-none absolute -right-10 -bottom-12 h-[155px] w-[155px] rounded-full border-[20px] border-white/30" />
          <div className="pointer-events-none absolute right-7 top-4 h-[90px] w-[90px] rounded-full border-[14px] border-brand/10" />

          <div className="relative flex items-center justify-between gap-2">
            <Chip tone="white">{p.grade}</Chip>
            <Chip tone={p.stokNum > 0 ? "green" : "red"} dot>
              {p.stokNum > 0 ? "Siap kirim" : "Stok habis"}
            </Chip>
          </div>

          <div className="tnum relative mt-5 text-[22px] font-extrabold tracking-tight text-deep">{p.stock}</div>
          <div className="relative mt-1.5 flex items-center gap-1.5 text-[11.5px] font-semibold text-deep/75">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z" />
              <circle cx="12" cy="10" r="2.5" />
            </svg>
            <span>{p.location}</span>
          </div>
        </div>

        {/* Product identity */}
        <div className="mt-4">
          <h2 className="text-[22px] font-extrabold tracking-tight text-ink">{p.name}</h2>
          <p className="mt-1 text-[12.5px] font-medium text-muted">{p.variant}</p>

          <div className="mt-2.5 inline-flex items-center gap-2 rounded-full bg-mist px-3 py-1.5 ring-1 ring-line">
            <span className="text-[12px] font-bold text-ink">{p.supplier}</span>
            {p.isVerified ? (
              <VerifiedBadge label={p.verified} compact />
            ) : (
              <span className="text-[10.5px] font-semibold text-muted">{p.verified}</span>
            )}
          </div>
        </div>

        {/* Account price + quick estimator */}
        <div className="mt-4 rounded-[20px] border border-brand/20 bg-white p-4 shadow-[0_4px_16px_rgba(22,163,74,0.06)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-muted">Harga akun Anda</p>
              <div className="mt-1.5 flex items-baseline gap-1">
                <span className="tnum text-[26px] font-extrabold tracking-tight text-ink">{p.price}</span>
                <span className="text-[12.5px] font-semibold text-muted">{p.unit}</span>
              </div>
            </div>
            <Chip tone="green">{p.term}</Chip>
          </div>
          <p className="mt-2 text-[11px] font-medium text-muted">{p.note}</p>

          {/* Interactive quick cost simulator */}
          <div className="mt-3.5 rounded-[14px] bg-mist p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-bold text-body">Simulasi cepat</span>
              <span className="tnum text-[12.5px] font-extrabold text-brand-dark">{rupiah(simTotal)}</span>
            </div>
            <div className="mt-2 flex gap-1.5">
              {uniquePresets.map((q) => {
                const on = q === activeSimQty;
                return (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setSimQty(q)}
                    className={`tnum flex-1 rounded-full py-1.5 text-[10.5px] font-bold transition-all ${
                      on ? "bg-brand text-white shadow-xs" : "bg-white text-body ring-1 ring-line hover:bg-soft/60"
                    }`}
                  >
                    {angka(q)} {p.satuan}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Key Facts */}
        <div className="mt-3.5 grid grid-cols-3 gap-2.5">
          <Fact icon="box" value={p.moq} label="MOQ" />
          <Fact icon="truck" value={p.lead} label="Lead kirim" />
          <Fact icon="clock" value={p.stockValue} label="Stok siap" />
        </div>

        {/* Offer details */}
        <div className="mt-5 rounded-[20px] border border-line bg-white p-4">
          <h3 className="text-[13.5px] font-extrabold text-ink">Rincian penawaran</h3>
          <div className="mt-3 space-y-2.5">
            <Row label="Termin pembayaran" value={p.termin} />
            <div className="h-px bg-line/70" />
            <Row label="Kemasan" value={p.packaging} />
            <div className="h-px bg-line/70" />
            <Row label="Lokasi gudang" value={p.location} />
            {p.nib ? (
              <>
                <div className="h-px bg-line/70" />
                <Row label="NIB Supplier" value={p.nib} />
              </>
            ) : null}
          </div>

          {p.catatan ? (
            <div className="mt-3.5 rounded-[14px] bg-mist px-3.5 py-2.5 text-[11px] font-medium leading-relaxed text-body">
              <span className="font-bold text-ink">Catatan supplier: </span>
              {p.catatan}
            </div>
          ) : null}
        </div>
      </div>

      <BottomCta
        onClick={() => nav(p.id ? `/rfq/new?produk=${p.id}` : "/rfq/new")}
        sub="RFQ akan dibroadcast ke seluruh supplier terverifikasi"
      >
        Minta Penawaran (RFQ)
      </BottomCta>
    </AppShell>
  );
}

function Fact({ icon, value, label }) {
  return (
    <div className="rounded-[16px] border border-line/80 bg-mist/70 px-2.5 py-3 text-center">
      <div className="mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-white text-brand-dark shadow-xs">
        <FactIcon icon={icon} />
      </div>
      <div className="tnum truncate text-[13px] font-extrabold text-ink">{value}</div>
      <div className="mt-0.5 text-[10px] font-semibold text-muted">{label}</div>
    </div>
  );
}

function FactIcon({ icon }) {
  const p = {
    width: 15,
    height: 15,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
  };

  if (icon === "box") {
    return (
      <svg {...p}>
        <path d="M4 7.5 12 3l8 4.5-8 4.5L4 7.5Z" strokeLinejoin="round" />
        <path d="M4 7.5V16.5L12 21l8-4.5V7.5M12 12v9" strokeLinejoin="round" />
      </svg>
    );
  }

  if (icon === "truck") {
    return (
      <svg {...p}>
        <path d="M3 7h11v8H3zM14 10h4l3 3v2h-7v-5Z" strokeLinejoin="round" />
        <circle cx="8" cy="18" r="1.7" />
        <circle cx="18" cy="18" r="1.7" />
      </svg>
    );
  }

  return (
    <svg {...p}>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v4l3 2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-[12px] font-medium text-muted">{label}</span>
      <span className="text-right text-[12px] font-bold text-ink">{value}</span>
    </div>
  );
}
