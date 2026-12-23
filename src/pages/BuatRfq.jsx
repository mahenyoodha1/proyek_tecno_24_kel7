import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AppShell, ScreenHeader, BottomCta } from "../components/Shell";
import { rfqDraft } from "../lib/data";
import {
  getProduk,
  listSupplierTerverifikasi,
  rupiah,
  angka,
} from "../lib/api";
import { supabase } from "../lib/supabase";
import { SATUAN, normSatuan } from "../lib/validate";

const TERM_DAYS = {
  Tunai: 0,
  "14 hari": 14,
  "30 hari": 30,
  "45 hari": 45,
};

export default function BuatRfq() {
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const produkId = sp.get("produk");

  const [term, setTerm] = useState(rfqDraft.activeTerm);
  const [qty, setQty] = useState(500);
  const [kota, setKota] = useState(rfqDraft.city);
  const [barang, setBarang] = useState(null);
  const [ready, setReady] = useState(false);
  const [suppliers, setSuppliers] = useState([]);
  const [suppliersReady, setSuppliersReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Mengambil detail produk berdasarkan ID dari katalog
  useEffect(() => {
    let alive = true;

    async function loadProduk() {
      if (!produkId) {
        // Form RFQ butuh produk; arahkan ke katalog supaya pengguna memilih dulu
        nav("/katalog", { replace: true });
        return;
      }

      try {
        const { data, error: e } = await getProduk(produkId);

        if (!alive) return;

        if (e) throw e;

        if (!data) {
          setError("Produk tidak ditemukan.");
          setReady(true);
          return;
        }

        if (data.suppliers?.status_verifikasi !== "terverifikasi") {
          setError("Supplier produk ini belum terverifikasi.");
          setReady(true);
          return;
        }

        setBarang(data);

        const moq = Number(data.moq) || 0;
        setQty(Math.max(100, moq));

        const termin = Number(data.termin_hari);
        setTerm(
          termin === 0
            ? "Tunai"
            : `${termin} hari`
        );

        setError("");
        setReady(true);
      } catch (e) {
        if (alive) {
          setError(e.message || "Gagal mengambil data produk.");
          setReady(true);
        }
      }
    }

    loadProduk();

    return () => {
      alive = false;
    };
  }, [produkId, nav]);

  // Mengambil daftar supplier terverifikasi
  useEffect(() => {
    let alive = true;

    async function loadSuppliers() {
      try {
        const { data, error: e } = await listSupplierTerverifikasi();

        if (!alive) return;

        if (e) throw e;

        setSuppliers(data || []);
      } catch (e) {
        if (alive) {
          setError(
            e.message || "Gagal mengambil daftar supplier."
          );
        }
      } finally {
        if (alive) setSuppliersReady(true);
      }
    }

    loadSuppliers();

    return () => {
      alive = false;
    };
  }, []);

  const moq = Number(barang?.moq) || 0;
  const minQty = Math.max(1, moq);

  // Deklarasi nama barang dan satuan harus sebelum step
  const namaBarang = barang?.nama || rfqDraft.product;
  const satuan = normSatuan(barang?.satuan || "kg");

  const step = satuan === "kL" ? 1 : 100;
  const harga = Number(barang?.harga) || 0;
  const estTotal = Math.round(qty * harga);

  const supplierLine = barang
    ? `Harga akun ${rupiah(barang.harga)}/${satuan} · MOQ ${angka(barang.moq)} ${satuan} · lead ${barang.lead_hari} hari`
    : rfqDraft.supplierLine;

  const ctaLabel = loading
    ? "Mengirim..."
    : `Kirim ke ${suppliers.length} Supplier`;

  const deadlineDate = new Date();
  deadlineDate.setDate(deadlineDate.getDate() + 7);

  const deadlineLabel = deadlineDate.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
  });

  const deadlineYear = deadlineDate.getFullYear();

  const formReady =
    ready &&
    suppliersReady &&
    barang !== null &&
    suppliers.length > 0 &&
    Boolean(supabase);

  return (
    <AppShell active="rfq" onNavigate={nav}>
      <ScreenHeader
        title="Buat RFQ"
        back
        onBack={() => nav(-1)}
      />

      <div className="px-6">
        <div className="flex items-center gap-2">
          <Step n="1" label="Barang" active />
          <Step n="2" label="Detail" />
          <Step n="3" label="Kirim" />
        </div>

        <div className="mt-4 space-y-2.5">
          {/* Barang */}
          <div className="rounded-[18px] border border-[#E6ECF2] bg-white px-4 py-3.5">
            <p className="text-[10px] font-bold tracking-[0.08em] text-muted uppercase">
              Barang
            </p>

            <div className="mt-1.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-[14px] font-bold text-ink">
                  {ready ? namaBarang : "Memuat produk..."}
                </p>

                <p className="mt-1 text-[11px] font-medium leading-relaxed text-muted">
                  {supplierLine}
                </p>
              </div>

              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#8A97A8"
                strokeWidth="2"
              >
                <path d="m9 6 6 6-6 6" />
              </svg>
            </div>
          </div>

          {/* Jumlah */}
          <div className="rounded-[18px] border border-[#E6ECF2] bg-white px-4 py-3.5">
            <p className="text-[10px] font-bold tracking-[0.08em] text-muted uppercase">
              Jumlah
            </p>

            <div className="mt-1.5 flex items-center justify-between gap-3">
              <div>
                <label className="flex items-baseline gap-1 text-[19px] font-extrabold tracking-tight text-ink">
                  <input
                    type="number"
                    min={minQty}
                    value={qty || ""}
                    onChange={(e) => setQty(Number(e.target.value))}
                    disabled={loading}
                    aria-label="Jumlah"
                    className="w-24 border-b border-[#D5DDE7] bg-transparent"
                  />
                  {satuan}
                </label>

                <p className="mt-1 text-[11px] font-medium text-muted">
                  {barang
                    ? `MOQ ${angka(moq)} ${satuan}`
                    : rfqDraft.qtyHint}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <QtyBtn
                  onClick={() =>
                    setQty((v) => Math.max(minQty, v - step))
                  }
                  label="Kurangi"
                  disabled={qty <= minQty || loading}
                >
                  <span className="block h-[2px] w-4 rounded bg-ink" />
                </QtyBtn>

                <QtyBtn
                  onClick={() => setQty((v) => v + step)}
                  label="Tambah"
                  disabled={loading}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </QtyBtn>
              </div>
            </div>
          </div>

          {/* Kota dan batas kirim */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-[18px] border border-[#E6ECF2] bg-white px-4 py-3.5">
              <p className="text-[10px] font-bold tracking-[0.08em] text-muted uppercase">
                Kota kirim
              </p>

              <input
                value={kota}
                onChange={(e) => setKota(e.target.value)}
                disabled={loading}
                aria-label="Kota kirim"
                className="mt-1.5 w-full border-b border-[#D5DDE7] bg-transparent text-[14px] font-bold text-ink"
              />

              <p className="mt-1 text-[11px] font-medium text-muted">
                Bisa diubah
              </p>
            </div>

            <div className="rounded-[18px] border border-[#E6ECF2] bg-white px-4 py-3.5">
              <p className="text-[10px] font-bold tracking-[0.08em] text-muted uppercase">
                Batas kirim
              </p>

              <p className="mt-1.5 text-[14px] font-bold text-ink">
                {deadlineLabel}
              </p>

              <p className="mt-1 text-[11px] font-medium text-muted">
                {deadlineYear}
              </p>
            </div>
          </div>

          {/* Termin */}
          <div className="pt-1">
            <div className="flex items-end justify-between">
              <p className="text-[13px] font-bold text-ink">
                Termin diminta
              </p>

              <p className="text-[11px] font-medium text-muted">
                {rfqDraft.termHint}
              </p>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-2">
              {rfqDraft.terms.map((t) => {
                const on = t === term;

                return (
                  <button
                    key={t}
                    type="button"
                    disabled={loading}
                    onClick={() => setTerm(t)}
                    className={`rounded-full px-4 py-[7px] text-[12px] font-semibold ${
                      on
                        ? "bg-soft text-brand-dark"
                        : "bg-chip text-muted"
                    }`}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Informasi broadcast */}
          <div className="flex items-start gap-3 rounded-[18px] bg-blue-soft px-4 py-3.5">
            <div className="mt-0.5 text-blue">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="M12 3 20 6v5c0 5-3.5 7.5-8 9-4.5-1.5-8-4-8-9V6l8-3Z" />
              </svg>
            </div>

            <div>
              <p className="text-[12px] font-bold text-blue-dark">
                {!suppliersReady
                  ? "Memuat supplier terverifikasi..."
                  : `Dikirim ke ${suppliers.length} supplier terverifikasi`}
              </p>

              <p className="mt-1 text-[11px] font-medium text-blue-dark/70">
                {rfqDraft.broadcastSub}
              </p>
            </div>
          </div>

          {/* Estimasi total */}
          <div className="flex items-end justify-between pt-1">
            <div>
              <p className="text-[12px] font-medium text-muted">
                Estimasi total
              </p>

              <p className="mt-1 text-[23px] font-extrabold tracking-tight text-ink">
                {rupiah(estTotal)}
              </p>
            </div>

            <p className="text-[11px] font-medium text-muted">
              {barang ? "Estimasi berdasarkan harga produk" : rfqDraft.estNote}
            </p>
          </div>

          {error && (
            <p className="text-[11px] font-semibold text-red-600">
              {error}
            </p>
          )}
        </div>

        <div className="h-2" />
      </div>

      <BottomCta
        onClick={handleKirim}
        disabled={loading || !formReady}
      >
        {ctaLabel}
      </BottomCta>
    </AppShell>
  );

  async function handleKirim() {
    setError("");

    if (!supabase) {
      setError("Supabase belum dikonfigurasi (.env).");
      return;
    }

    if (!barang || !produkId) {
      setError("Silakan pilih produk dari katalog terlebih dahulu.");
      return;
    }

    if (!Number.isFinite(qty) || qty < minQty) {
      setError(`Jumlah minimal ${angka(minQty)} ${satuan} (MOQ).`);
      return;
    }

    if (!SATUAN.includes(satuan)) {
      setError("RFQ hanya mendukung satuan kg atau kL.");
      return;
    }

    if (!kota.trim()) {
      setError("Kota kirim wajib diisi.");
      return;
    }

    if (!suppliersReady) {
      setError("Daftar supplier masih dimuat.");
      return;
    }

    if (suppliers.length < 1) {
      setError("Belum ada supplier terverifikasi untuk diundang.");
      return;
    }

    if (!TERM_DAYS.hasOwnProperty(term)) {
      setError("Silakan pilih termin pembayaran yang tersedia.");
      return;
    }

    setLoading(true);

    let rfqId = null;

    try {
      const deadline = new Date();
      deadline.setDate(deadline.getDate() + 7);

      const deadlineValue = deadline.toISOString().slice(0, 10);

      // Simpan RFQ
      const { data: rfq, error: rfqError } = await supabase
        .from("rfqs")
        .insert({
          buyer_name: "PT Sinar Jaya",
          produk: namaBarang,
          qty_kg: qty,
          satuan,
          kota_kirim: kota.trim(),
          deadline: deadlineValue,
          termin_hari: TERM_DAYS[term],
          status: "terkirim",
        })
        .select("id")
        .single();

      if (rfqError) throw rfqError;

      rfqId = rfq.id;

      // Siapkan undangan untuk semua supplier terverifikasi
      const invites = suppliers.map((s) => ({
        rfq_id: rfq.id,
        supplier_id: s.id,
      }));

      const { error: inviteError } = await supabase
        .from("rfq_invites")
        .insert(invites);

      if (inviteError) throw inviteError;

      // Berhasil
      nav(`/rfq/${rfq.id}/quotes`);
    } catch (e) {
      // Jika undangan gagal, hapus RFQ agar tidak tertinggal
      if (rfqId) {
        const { error: cleanupError } = await supabase
          .from("rfqs")
          .delete()
          .eq("id", rfqId);

        if (cleanupError) {
          setError(
            `Undangan supplier gagal dan RFQ belum berhasil dibersihkan. ${cleanupError.message}`
          );
        } else {
          setError(e.message || "Gagal mengirim RFQ.");
        }
      } else {
        setError(e.message || "Gagal mengirim RFQ.");
      }
    } finally {
      setLoading(false);
    }
  }
}

function Step({ n, label, active }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-4 py-[7px] text-[12px] font-semibold ${
        active ? "bg-soft text-brand-dark" : "bg-chip text-muted"
      }`}
    >
      <span
        className={`inline-flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold ${
          active
            ? "bg-brand text-white"
            : "bg-[#D7DEE7] text-white"
        }`}
      >
        {n}
      </span>

      {label}
    </span>
  );
}

function QtyBtn({ onClick, label, children, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      disabled={disabled}
      className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-chip text-ink active:bg-[#E8EDF3] disabled:opacity-40"
    >
      {children}
    </button>
  );
}
