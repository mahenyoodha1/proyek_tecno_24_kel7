import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AppShell, ScreenHeader, Chip, BottomCta } from "../components/Shell";
import { product as fallback } from "../lib/data";
import { getProduk, rupiah, angka, terminLabel } from "../lib/api";

const toView = (p) => {
  const supplierStatus = p.suppliers?.status_verifikasi;

  return {
    id: p.id,
    name: p.nama || "Produk tanpa nama",
    variant:
      [p.grade, p.kemasan].filter(Boolean).join(" · ") ||
      "Spesifikasi standar",
    grade: p.grade || "Tanpa grade",
    stock: `${angka(p.stok)} ${p.satuan || "kg"} tersedia`,
    stockValue: `${angka(p.stok)} ${p.satuan || "kg"}`,
    location: p.lokasi || "Lokasi gudang belum diisi",
    supplier: p.suppliers?.nama || "Supplier",
    verified:
      supplierStatus === "terverifikasi"
        ? "Supplier terverifikasi"
        : "Belum terverifikasi",
    isVerified: supplierStatus === "terverifikasi",
    price: rupiah(p.harga),
    unit: `/ ${p.satuan || "kg"}`,
    term: terminLabel(p.termin_hari),
    note: `MOQ ${angka(p.moq)} ${p.satuan || "kg"} · lead ${angka(p.lead_hari)} hari`,
    moq: `${angka(p.moq)} ${p.satuan || "kg"}`,
    lead: `${angka(p.lead_hari)} hari`,
    packaging: p.kemasan || "—",
    termin: terminLabel(p.termin_hari),
    catatan: p.catatan || "",
  };
};

export default function DetailProduk() {
  const nav = useNavigate();
  const { produkId } = useParams();

  const [data, setData] = useState(produkId ? null : fallback);
  const [loading, setLoading] = useState(Boolean(produkId));
  const [error, setError] = useState("");

  useEffect(() => {
    if (!produkId) {
      setData(fallback);
      setLoading(false);
      return;
    }

    let alive = true;

    async function loadDetail() {
      setLoading(true);
      setError("");
      setData(null);

      try {
        const { data: row, error: e } = await getProduk(produkId);

        if (!alive) return;

        if (e) {
          setError(e.message || "Gagal mengambil detail produk.");
          setData(null);
        } else if (!row) {
          setError("Produk tidak ditemukan atau sudah dihapus.");
          setData(null);
        } else {
          setData(toView(row));
        }
      } catch (err) {
        if (!alive) return;

        setError(err.message || "Terjadi kesalahan saat mengambil produk.");
        setData(null);
      } finally {
        if (alive) setLoading(false);
      }
    }

    loadDetail();

    return () => {
      alive = false;
    };
  }, [produkId]);

  if (loading) {
    return (
      <AppShell active="home" onNavigate={(path) => nav(path)}>
        <ScreenHeader
          title="Detail Produk"
          back
          onBack={() => nav("/katalog")}
        />

        <div className="px-6">
          <div className="rounded-[16px] border border-dashed border-[#D5DDE7] bg-[#F9FBFD] px-4 py-8 text-center">
            <p className="text-[12px] font-semibold text-muted">
              Memuat detail produk...
            </p>
          </div>
        </div>
      </AppShell>
    );
  }

  if (error || !data) {
    return (
      <AppShell active="home" onNavigate={(path) => nav(path)}>
        <ScreenHeader
          title="Detail Produk"
          back
          onBack={() => nav("/katalog")}
        />

        <div className="px-6">
          <div className="rounded-[16px] border border-dashed border-[#D5DDE7] bg-[#F9FBFD] px-4 py-6 text-center">
            <p className="text-[12px] font-semibold text-ink">
              {error || "Detail produk tidak tersedia."}
            </p>

            <button
              type="button"
              onClick={() => nav("/katalog")}
              className="mt-3 rounded-full bg-soft px-4 py-[7px] text-[11.5px] font-bold text-brand-dark"
            >
              Kembali ke katalog
            </button>
          </div>
        </div>
      </AppShell>
    );
  }

  const p = data;

  return (
    <AppShell active="home" onNavigate={(path) => nav(path)}>
      <ScreenHeader
        title="Detail Produk"
        back
        onBack={() => nav("/katalog")}
        right={
          <button
            type="button"
            aria-label="Cari produk"
            onClick={() => nav("/katalog")}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-chip text-ink"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="6.5" />
              <path d="m16.2 16.2 3.8 3.8" />
            </svg>
          </button>
        }
      />

      <div className="px-6">
        {/* Informasi stok */}
        <div
          className="relative h-[152px] overflow-hidden rounded-[20px] px-5 pt-4"
          style={{
            background:
              "linear-gradient(135deg, #EAF9F0 0%, #BFECD4 100%)",
          }}
        >
          <div className="absolute -right-10 -bottom-12 h-[150px] w-[150px] rounded-full border-[20px] border-white/25" />

          <div className="absolute right-6 top-5 h-[100px] w-[100px] rounded-full border-[16px] border-brand/10" />

          <div className="relative flex items-start justify-between">
            <Chip tone="white">{p.grade}</Chip>
          </div>

          <div className="relative mt-5 text-[20px] font-extrabold tracking-tight text-deep">
            {p.stock}
          </div>

          <div className="relative mt-1 text-[11.5px] font-medium text-deep/70">
            {p.location}
          </div>
        </div>

        {/* Identitas produk */}
        <div className="mt-3.5">
          <h2 className="text-[21px] font-extrabold tracking-tight text-ink">
            {p.name}
          </h2>

          <p className="mt-1 text-[12.5px] font-medium text-muted">
            {p.variant}
          </p>

          <div className="mt-2 flex items-center gap-1.5">
            <span className="text-[13px] font-bold text-ink">
              {p.supplier}
            </span>

            {p.isVerified && <ShieldTick />}

            <span
              className={`text-[11px] font-semibold ${
                p.isVerified ? "text-brand-dark" : "text-muted"
              }`}
            >
              {p.verified}
            </span>
          </div>
        </div>

        {/* Harga dan termin */}
        <div className="mt-3.5 rounded-[18px] border border-[#E6ECF2] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-medium text-muted">
                Harga akun Anda
              </p>

              <div className="mt-1.5 flex items-end gap-1">
                <span className="text-[24px] font-extrabold tracking-tight text-ink">
                  {p.price}
                </span>

                <span className="mb-1 text-[12.5px] font-semibold text-muted">
                  {p.unit}
                </span>
              </div>
            </div>

            <Chip tone="green">{p.term}</Chip>
          </div>

          <p className="mt-2.5 text-[10.5px] font-medium text-muted">
            {p.note}
          </p>
        </div>

        {/* Informasi tambahan */}
        <div className="mt-3 grid grid-cols-3 gap-2.5">
          <Fact icon="box" value={p.moq} label="MOQ" />
          <Fact icon="truck" value={p.lead} label="Lead kirim" />
          <Fact icon="clock" value={p.stockValue} label="Stok siap" />
        </div>

        {/* Rincian penawaran */}
        <div className="mt-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[13.5px] font-bold text-ink">
              Rincian penawaran
            </h3>

            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#8A97A8"
              strokeWidth="2"
            >
              <path d="m9 6 6 6-6 6" />
            </svg>
          </div>

          <div className="mt-2.5 space-y-2.5">
            <Row
              label="Termin pembayaran"
              value={p.termin}
            />

            <div className="h-px bg-[#EEF2F6]" />

            <Row
              label="Kemasan"
              value={p.packaging}
            />
          </div>

          {p.catatan ? (
            <p className="mt-2.5 text-[10.5px] font-medium text-muted">
              {p.catatan}
            </p>
          ) : null}
        </div>

        <div className="h-2" />
      </div>

      <BottomCta
        onClick={() => nav(`/rfq/new?produk=${p.id}`)}
        sub="Dikirim ke semua supplier terverifikasi"
      >
        Minta Penawaran
      </BottomCta>
    </AppShell>
  );
}

function Fact({ icon, value, label }) {
  return (
    <div className="rounded-[14px] bg-mist px-2 py-2.5 text-center">
      <div className="mx-auto mb-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-white text-brand-dark">
        <FactIcon icon={icon} />
      </div>

      <div className="text-[13px] font-extrabold text-ink">
        {value}
      </div>

      <div className="mt-0.5 text-[10px] font-medium text-muted">
        {label}
      </div>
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
    strokeWidth: 1.8,
  };

  if (icon === "box") {
    return (
      <svg {...p}>
        <path d="M4 7.5 12 3l8 4.5-8 4.5L4 7.5Z" />
        <path d="M4 7.5V16.5L12 21l8-4.5V7.5M12 12v9" />
      </svg>
    );
  }

  if (icon === "truck") {
    return (
      <svg {...p}>
        <path d="M3 7h11v8H3zM14 10h4l3 3v2h-7v-5Z" />
        <circle cx="8" cy="18" r="1.7" />
        <circle cx="18" cy="18" r="1.7" />
      </svg>
    );
  }

  return (
    <svg {...p}>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v4l3 2" />
    </svg>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-[12.5px] font-medium text-body">
        {label}
      </span>

      <span className="text-[12.5px] font-bold text-ink">
        {value}
      </span>
    </div>
  );
}

function ShieldTick() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#15803D"
      strokeWidth="1.8"
    >
      <path d="M12 3 20 6v5c0 5-3.5 7.5-8 9-4.5-1.5-8-4-8-9V6l8-3Z" />
      <path d="m9 12 2 2 4-5" />
    </svg>
  );
}
