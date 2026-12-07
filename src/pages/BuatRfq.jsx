import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AppShell, ScreenHeader, BottomCta } from "../components/Shell";
import { rfqDraft } from "../lib/data";
import { getProduk, listSupplierTerverifikasi, rupiah, angka } from "../lib/api";
import { supabase } from "../lib/supabase";

const TERM_DAYS = { Tunai: 0, "14 hari": 14, "30 hari": 30, "45 hari": 45 };

export default function BuatRfq() {
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const produkId = sp.get("produk");
  const [term, setTerm] = useState(rfqDraft.activeTerm);
  const [qty, setQty] = useState(500);
  const [barang, setBarang] = useState(null);
  const [ready, setReady] = useState(!produkId);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!produkId) return;
    let alive = true;
    (async () => {
      const { data: p, error: pe } = await getProduk(produkId);
      if (!alive) return;
      if (pe) setError(pe.message);
      if (!p) {
        setError((prev) => prev || "Produk tidak ditemukan.");
        setReady(true);
        return;
      }
      setBarang(p);
      const moq = Number(p.moq) > 0 ? Number(p.moq) : 0;
      setQty(moq > 0 ? Math.ceil(moq / 100) * 100 : 500);
      const t = Number(p.termin_hari);
      setTerm(t === 0 ? "Tunai" : `${t} hari`);
      setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, [produkId]);

  useEffect(() => {
    let alive = true;
    (async () => {
      const { data, error: e } = await listSupplierTerverifikasi();
      if (!alive) return;
      if (e) setError(e.message);
      else setSuppliers(data || []);
    })();
    return () => {
      alive = false;
    };
  }, []);

  const moq = Number(barang?.moq) || 0;
  const step = 100;
  const harga = Number(barang?.harga) || 0;
  const estTotal = Math.round(qty * harga);
  const namaBarang = barang?.nama || rfqDraft.product;
  const satuan = barang?.satuan || "kg";
  const minQty = Math.max(100, moq);
  const ctaLabel = loading ? "Mengirim..." : suppliers.length > 0 ? `Kirim ke ${suppliers.length} Supplier` : "Kirim RFQ";
  const supplierLine = barang
    ? `Harga akun ${rupiah(barang.harga)}/${satuan} · MOQ ${angka(barang.moq)} ${satuan} · lead ${barang.lead_hari} hari`
    : rfqDraft.supplierLine;

  return (
    <AppShell active="rfq" onNavigate={nav}>
      <ScreenHeader title="Buat RFQ" back onBack={() => nav("/")} />

      <div className="px-6">
        <div className="flex items-center gap-2">
          <Step n="1" label="Barang" active />
          <Step n="2" label="Detail" />
          <Step n="3" label="Kirim" />
        </div>

        <div className="mt-4 space-y-2.5">
          <div className="rounded-[18px] border border-[#E6ECF2] bg-white px-4 py-3.5">
            <p className="text-[10px] font-bold tracking-[0.08em] text-muted uppercase">Barang</p>
            <div className="mt-1.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-[14px] font-bold text-ink">{namaBarang}</p>
                <p className="mt-1 text-[11px] font-medium leading-relaxed text-muted">{supplierLine}</p>
              </div>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8A97A8" strokeWidth="2">
                <path d="m9 6 6 6-6 6" />
              </svg>
            </div>
          </div>

          <div className="rounded-[18px] border border-[#E6ECF2] bg-white px-4 py-3.5">
            <p className="text-[10px] font-bold tracking-[0.08em] text-muted uppercase">Jumlah</p>
            <div className="mt-1.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-[19px] font-extrabold tracking-tight text-ink">
                  {angka(qty)} {satuan}
                </p>
                <p className="mt-1 text-[11px] font-medium text-muted">
                  {barang ? `MOQ ${angka(moq)} ${satuan}` : rfqDraft.qtyHint}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <QtyBtn
                  onClick={() => setQty((v) => Math.max(minQty, v - step))}
                  label="Kurangi"
                  disabled={qty <= minQty}
                >
                  <span className="block h-[2px] w-4 rounded bg-ink" />
                </QtyBtn>
                <QtyBtn onClick={() => setQty((v) => v + step)} label="Tambah">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </QtyBtn>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-[18px] border border-[#E6ECF2] bg-white px-4 py-3.5">
              <p className="text-[10px] font-bold tracking-[0.08em] text-muted uppercase">Kota kirim</p>
              <p className="mt-1.5 text-[14px] font-bold text-ink">{rfqDraft.city}</p>
              <p className="mt-1 text-[11px] font-medium text-muted">{rfqDraft.cityHint}</p>
            </div>
            <div className="rounded-[18px] border border-[#E6ECF2] bg-white px-4 py-3.5">
              <p className="text-[10px] font-bold tracking-[0.08em] text-muted uppercase">Batas kirim</p>
              <p className="mt-1.5 text-[14px] font-bold text-ink">{rfqDraft.deadline}</p>
              <p className="mt-1 text-[11px] font-medium text-muted">{rfqDraft.deadlineYear}</p>
            </div>
          </div>

          <div className="pt-1">
            <div className="flex items-end justify-between">
              <p className="text-[13px] font-bold text-ink">Termin diminta</p>
              <p className="text-[11px] font-medium text-muted">{rfqDraft.termHint}</p>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {rfqDraft.terms.map((t) => {
                const on = t === term;
                return (
                  <button
                    key={t}
                    onClick={() => setTerm(t)}
                    className={`rounded-full px-4 py-[7px] text-[12px] font-semibold ${
                      on ? "bg-soft text-brand-dark" : "bg-chip text-muted"
                    }`}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-[18px] bg-blue-soft px-4 py-3.5">
            <div className="mt-0.5 text-blue">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M12 3 20 6v5c0 5-3.5 7.5-8 9-4.5-1.5-8-4-8-9V6l8-3Z" />
              </svg>
            </div>
            <div>
              <p className="text-[12px] font-bold text-blue-dark">
                {ready && suppliers.length > 0
                  ? `Dikirim ke ${suppliers.length} supplier terverifikasi`
                  : "Memuat supplier terverifikasi..."}
              </p>
              <p className="mt-1 text-[11px] font-medium text-blue-dark/70">{rfqDraft.broadcastSub}</p>
            </div>
          </div>

          <div className="flex items-end justify-between pt-1">
            <div>
              <p className="text-[12px] font-medium text-muted">Estimasi total</p>
              <p className="mt-1 text-[23px] font-extrabold tracking-tight text-ink">{rupiah(estTotal)}</p>
            </div>
            <p className="text-[11px] font-medium text-muted">{barang ? "sudah termasuk ongkir" : rfqDraft.estNote}</p>
          </div>

          {error ? <p className="text-[11px] font-semibold text-red-600">{error}</p> : null}
        </div>

        <div className="h-2" />
      </div>
      <BottomCta onClick={handleKirim} disabled={loading || !ready || !barang}>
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
    if (qty < minQty) {
      setError(`Jumlah minimal ${angka(minQty)} ${satuan} (MOQ).`);
      return;
    }
    if (suppliers.length < 1) {
      setError("Belum ada supplier terverifikasi untuk diundang.");
      return;
    }
    if (!ready) {
      setError("Data produk belum siap.");
      return;
    }
    setLoading(true);
    try {
      const deadline = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
      const { data: rfq, error: e1 } = await supabase
        .from("rfqs")
        .insert({
          buyer_name: "PT Sinar Jaya",
          produk: namaBarang,
          qty_kg: qty,
          kota_kirim: rfqDraft.city,
          deadline,
          termin_hari: TERM_DAYS[term] ?? null,
          status: "terkirim",
        })
        .select("id")
        .single();
      if (e1) throw e1;

      const invites = suppliers.map((s) => ({ rfq_id: rfq.id, supplier_id: s.id }));
      const { error: e2 } = await supabase.from("rfq_invites").insert(invites);
      if (e2) throw e2;

      nav(`/rfq/${rfq.id}/quotes`);
    } catch (e) {
      setError(e.message || "Gagal mengirim RFQ.");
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
          active ? "bg-brand text-white" : "bg-[#D7DEE7] text-white"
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
      onClick={onClick}
      aria-label={label}
      disabled={disabled}
      className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-chip text-ink active:bg-[#E8EDF3] disabled:opacity-40"
    >
      {children}
    </button>
  );
}
