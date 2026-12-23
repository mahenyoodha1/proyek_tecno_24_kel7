// Frame 5 figcraft: "Konfirmasi PO" — data asli dari purchase_orders + quotes + suppliers + rfqs.

import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AppShell, ScreenHeader } from "../components/Shell";
import { supabase } from "../lib/supabase";
import { rupiah, angka, terminLabel } from "../lib/api";

const rupiahFull = (n) => "Rp" + Number(n || 0).toLocaleString("id-ID");

export default function KonfirmasiPo() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const quoteId = params.get("quote");

  const [po, setPo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;

    async function load() {
      if (!supabase) {
        if (alive) setError("Supabase belum dikonfigurasi (.env).");
        setLoading(false);
        return;
      }
      if (alive) setLoading(true);
      setError("");
      try {
        let query = supabase
          .from("purchase_orders")
          .select(
            "id, nomor_po, status, approval_level, created_at, " +
              "quotes(id, harga_per_kg, termin_hari, lead_hari, moq_kg, ongkir, total, status, " +
              "  suppliers(nama, nib, rekening, status_verifikasi)), " +
              "rfqs(id, produk, qty_kg, satuan, kota_kirim)"
          );
        // Tanpa ?quote= (menu Order / Riwayat), tampilkan PO terbaru
        query = quoteId ? query.eq("quote_id", quoteId) : query.order("created_at", { ascending: false }).limit(1);
        const { data, error: e } = await query.maybeSingle();
        if (e) throw e;
        if (alive) setPo(data || null);
      } catch (e) {
        if (alive) setError(e.message || "Gagal memuat data PO.");
      } finally {
        if (alive) setLoading(false);
      }
    }

    load();
    return () => {
      alive = false;
    };
  }, [quoteId]);

  async function konfirmasi() {
    setSaving(true);
    setError("");
    const { error: e } = await supabase.from("purchase_orders").update({ status: "dikirim" }).eq("id", po.id);
    if (e) setError(e.message || "Gagal mengonfirmasi PO.");
    else setPo((v) => ({ ...v, status: "dikirim" }));
    setSaving(false);
  }

  if (loading) {
    return (
      <AppShell active="order" onNavigate={(p) => nav(p)}>
        <ScreenHeader title="Konfirmasi PO" back onBack={() => nav("/")} />
        <div className="px-6 pt-4 text-center text-[11.5px] font-medium text-muted">Memuat PO…</div>
      </AppShell>
    );
  }

  if (!po) {
    return (
      <AppShell active="order" onNavigate={(p) => nav(p)}>
        <ScreenHeader title="Konfirmasi PO" back onBack={() => nav("/")} />
        <div className="px-6">
          <div className="mt-2 rounded-[18px] border border-dashed border-[#D5DDE7] bg-[#F9FBFD] px-5 py-8 text-center">
            <p className="text-[13px] font-bold text-ink">
              PO belum tersedia
            </p>
            <p className="mt-1.5 text-[11px] font-medium text-muted">
              {error || "Pilih penawaran dulu di halaman bandingkan penawaran."}
            </p>
            <button
              onClick={() => nav("/")}
              className="mt-4 rounded-full bg-chip px-4 py-2 text-[11.5px] font-semibold text-ink"
            >
              Kembali ke Beranda
            </button>
          </div>
        </div>
      </AppShell>
    );
  }

  const quote = po.quotes;
  const supplier = quote.suppliers;
  const rfq = po.rfqs;

  const qty = Number(rfq.qty_kg) || 0;
  const hargaPerKg = Number(quote.harga_per_kg) || 0;
  const ongkir = Number(quote.ongkir) || 0;
  const subtotal = qty * hargaPerKg;
  const biayaTermin = Math.max(0, Number(quote.total) - subtotal - ongkir);

  const verified = supplier.status_verifikasi === "terverifikasi";
  const isDraft = po.status === "draft";

  const initial = supplier.nama
    .replace(/^Supplier\s+/i, "")
    .slice(0, 2)
    .toUpperCase();

  const rows = [
    { label: "Subtotal barang", value: rupiahFull(subtotal) },
    { label: "Ongkir", value: rupiahFull(ongkir) },
    { label: "Biaya termin", value: rupiahFull(biayaTermin) },
  ];

  const flow = ["PO dibuat", "Konfirmasi", "Invoice terbit"];
  const doneCount = isDraft ? 1 : 2;

  return (
    <AppShell active="order" onNavigate={(p) => nav(p)}>
      <ScreenHeader title="Konfirmasi PO" back onBack={() => nav(`/rfq/${rfq.id}/quotes`)} />

      <div className="px-6">
        <div className="rounded-[16px] border border-[#E5E9F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-soft text-[13px] font-extrabold text-brand-dark">
              {initial}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-[13.5px] font-extrabold text-ink">{supplier.nama}</p>
                <Shield />
              </div>
              <p className={`mt-1 text-[10px] font-semibold ${verified ? "text-brand-dark" : "text-amber"}`}>
                {verified ? "NIB & NPWP terverifikasi" : "Belum terverifikasi"}
              </p>
              <p className="mt-0.5 truncate text-[10px] font-medium text-muted">
                {supplier.rekening ? `Rekening ${supplier.rekening}` : "Rekening belum diisi"}
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-[#F4F7FA] px-2.5 py-[5px] text-[8.5px] font-bold text-muted">
              {isDraft ? "DRAFT" : "DIKIRIM"}
            </span>
          </div>
        </div>

        <div className="mt-4">
          <h2 className="text-[12.5px] font-extrabold text-ink">Rincian pesanan</h2>
          <div className="mt-2 rounded-[16px] border border-[#E5E9F0] bg-white p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#F4F7FA] text-body">
                <BoxIcon />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-bold text-ink">
                  {rfq.produk}
                </p>
                <p className="mt-1 text-[10.5px] font-medium text-body">
                  {angka(qty)} {rfq.satuan} × {rupiahFull(hargaPerKg)}
                </p>
                <p className="mt-0.5 text-[9.5px] font-medium text-muted">
                  MOQ {angka(quote.moq_kg)} {rfq.satuan} · Lead {quote.lead_hari} hr
                </p>
              </div>
              <p className="shrink-0 text-[13px] font-extrabold text-ink">{rupiahFull(subtotal)}</p>
            </div>
          </div>
        </div>

        <div className="mt-3">
          <div className="rounded-[16px] border border-[#E5E9F0] bg-white p-4">
            <div className="space-y-3">
              {rows.map((r, i) => (
                <div key={r.label}>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-[11.5px] font-medium text-body">{r.label}</span>
                    <span className="text-[11.5px] font-bold text-ink">{r.value}</span>
                  </div>
                  {i < rows.length - 1 ? <div className="mt-3 h-px bg-[#EDF1F6]" /> : null}
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-end justify-between gap-4 border-t border-[#E5E9F0] pt-3.5">
              <span className="text-[11.5px] font-bold text-ink">Total dibayar</span>
              <span className="text-[20px] font-extrabold tracking-tight text-brand-dark">
                {rupiahFull(quote.total)}
              </span>
            </div>

            <div className="mt-3.5 flex items-center justify-between gap-4">
              <span className="text-[11px] font-semibold text-muted">Termin</span>
              <span className="rounded-full bg-soft px-3 py-[5px] text-[9.5px] font-bold text-brand-dark">
                {terminLabel(quote.termin_hari)}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-4">
          <p className="text-[12px] font-bold text-ink">Alur dokumen</p>
          <div className="mt-3 flex items-center gap-2">
            {flow.map((f, i) => {
              const done = i < doneCount;
              return (
                <div key={f} className="flex flex-1 items-center">
                  <div className="flex flex-col items-center gap-1.5">
                    <span
                      className={`flex h-[14px] w-[14px] items-center justify-center rounded-full text-[8px] font-bold ${
                        done ? "bg-brand text-white" : "border border-[#C6CFD9] bg-white text-transparent"
                      }`}
                    >
                      {i + 1}
                    </span>
                    <span className={`text-[8.5px] font-semibold ${done ? "text-body" : "text-muted"}`}>{f}</span>
                  </div>
                  {i < flow.length - 1 ? <div className="mx-1.5 h-px flex-1 bg-[#DDE3EA]" /> : null}
                </div>
              );
            })}
          </div>

          {isDraft ? (
            <div className="mt-3 flex items-start gap-2 rounded-[12px] bg-amber-soft px-3 py-2.5">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#B45309" strokeWidth="1.8">
                <path d="M12 3.5 22 20.5H2L12 3.5Z" />
                <path d="M12 9.5v5M12 17.4v.6" />
              </svg>
              <p className="text-[9.5px] font-semibold leading-relaxed text-amber">
                PO masih draft — konfirmasi diperlukan.
              </p>
            </div>
          ) : (
            <div className="mt-3 flex items-center justify-between gap-4 rounded-[12px] bg-[#F4F7FA] px-3 py-2.5">
              <div className="min-w-0">
                <p className="text-[9.5px] font-bold text-body">{po.nomor_po}</p>
                <p className="mt-0.5 text-[8.5px] font-medium text-muted">
                  Dibuat {new Date(po.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                </p>
              </div>
              <span className="shrink-0 text-[9.5px] font-semibold text-muted">Level {po.approval_level}</span>
            </div>
          )}
        </div>

        {error ? <p className="mt-3 text-[11px] font-semibold text-red-600">{error}</p> : null}

        <div className="mt-5">
          <button
            onClick={isDraft ? konfirmasi : () => nav("/")}
            disabled={saving}
            className="w-full rounded-[18px] bg-brand px-5 py-[15px] text-[13.5px] font-extrabold text-white"
          >
            {saving ? "Menyimpan..." : isDraft ? "Konfirmasi PO" : "Kembali ke Beranda"}
          </button>
          <p className="mt-2 text-center text-[10px] font-semibold text-muted">
            {isDraft ? "Pembayaran belum tersedia di versi demo" : "PO sudah dikonfirmasi"}
          </p>
        </div>
        <div className="h-[96px]" />
      </div>
    </AppShell>
  );
}

function BoxIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M4 7.5 12 3l8 4.5-8 4.5L4 7.5Z" />
      <path d="M4 7.5V16.5L12 21l8-4.5V7.5M12 12v9" />
    </svg>
  );
}

function Shield() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#15803D" strokeWidth="1.9">
      <path d="M12 3 20 6v5c0 5-3.5 7.5-8 9-4.5-1.5-8-4-8-9V6l8-3Z" />
      <path d="m9 12 2 2 4-5" />
    </svg>
  );
}