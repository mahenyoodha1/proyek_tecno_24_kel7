// Frame 4 figcraft: "4 Penawaran" — layout, warna, proporsi ikut .figcraft.
// Data: quotes nyata dari Supabase per RFQ.

import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AppShell, ScreenHeader } from "../components/Shell";
import { supabase } from "../lib/supabase";

const rupiah = (n) => "Rp" + new Intl.NumberFormat("id-ID").format(Math.round(Number(n) || 0));
const ribu = (n) => {
  const v = Number(n) || 0;
  return v >= 1000 ? `${Math.round(v / 1000)}rb` : rupiah(v);
};

export default function BandingkanPenawaran() {
  const { rfqId } = useParams();
  const nav = useNavigate();
  const [rfq, setRfq] = useState(null);
  const [rows, setRows] = useState([]);
  const [picked, setPicked] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;

    async function load() {
      if (!supabase) {
        setLoading(false);
        setError("Supabase belum dikonfigurasi (.env).");
        return;
      }
      setLoading(true);
      setError("");
      try {
        let id = rfqId;
        if (!id) {
          const { data: latest } = await supabase
            .from("rfqs")
            .select("id")
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();
          id = latest?.id;
        }
        if (!id) {
          if (alive) {
            setRfq(null);
            setRows([]);
          }
          return;
        }

        const { data: r, error: e1 } = await supabase
          .from("rfqs")
          .select("id, produk, qty_kg, kota_kirim, deadline, termin_hari, created_at, status, satuan")
          .eq("id", id)
          .single();
        if (e1) throw e1;

        const { data: qs, error: e2 } = await supabase
          .from("quotes")
          .select(
            "id, harga_per_kg, termin_hari, lead_hari, moq_kg, ongkir, total, status, supplier_id, suppliers(nama, status_verifikasi)"
          )
          .eq("rfq_id", id)
          .order("total", { ascending: true });
        if (e2) throw e2;

        if (!alive) return;
        setRfq(r);
        setRows(qs || []);
        const pre = (qs || []).find((q) => q.status === "dipilih");
        setPicked(pre ? pre.id : ((qs || [])[0]?.id ?? null));
      } catch (e) {
        if (alive) setError(e.message || "Gagal memuat penawaran.");
      } finally {
        if (alive) setLoading(false);
      }
    }

    load();
    return () => {
      alive = false;
    };
  }, [rfqId]);

  async function pilih() {
    if (!rfq || !picked) return;
    setSaving(true);
    setError("");
    try {
      const { data: cur, error: e0 } = await supabase.from("rfqs").select("status").eq("id", rfq.id).single();
      if (e0) throw e0;
      if (cur.status === "selesai") {
        const dipilih = rows.find((r) => r.status === "dipilih");
        if (!dipilih) throw new Error("RFQ sudah selesai. Muat ulang halaman.");
        nav(`/po/confirm?quote=${dipilih.id}`);
        return;
      }
      const { data: existing } = await supabase
        .from("purchase_orders")
        .select("id")
        .eq("rfq_id", rfq.id)
        .eq("quote_id", picked)
        .maybeSingle();

      if (!existing) {
        const { error: e1 } = await supabase
          .from("purchase_orders")
          .insert({ rfq_id: rfq.id, quote_id: picked, status: "draft", approval_level: 1 })
          .select("id")
          .single();
        if (e1) throw e1;
      }

      const { error: e2 } = await supabase.from("quotes").update({ status: "dipilih" }).eq("id", picked);
      if (e2) throw e2;

      const others = rows.filter((r) => r.id !== picked).map((r) => r.id);
      if (others.length) {
        const { error: e3 } = await supabase.from("quotes").update({ status: "ditolak" }).in("id", others);
        if (e3) throw e3;
      }

      const { error: e4 } = await supabase.from("rfqs").update({ status: "selesai" }).eq("id", rfq.id);
      if (e4) throw e4;

      nav(`/po/confirm?quote=${picked}`);
    } catch (e) {
      setError(e.message || "Gagal memilih penawaran.");
    } finally {
      setSaving(false);
    }
  }

  const bestId = rows.length ? rows[0].id : null;
  const pickedRow = rows.find((r) => r.id === picked) || null;
  const other = rows.find((r) => r.id !== bestId) || null;
  const hemat = pickedRow && other ? Number(other.total) - Number(pickedRow.total) : 0;

  const title = rows.length ? `${rows.length} Penawaran` : "Penawaran";
  const productLine = rfq ? `${rfq.produk} · ${Number(rfq.qty_kg)} ${rfq.satuan}` : "-";
  const subLine = rfq
    ? `Kirim ke ${rfq.kota_kirim}${rfq.deadline ? ` · batas ${new Date(rfq.deadline).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}` : ""}`
    : "";

  return (
    <AppShell active="rfq" onNavigate={(p) => nav(p)}>
      <ScreenHeader
        title={title}
        back
        onBack={() => nav("/")}
        right={
          <span className="rounded-full bg-[#EFF6FF] px-3 py-[6px] text-[10px] font-bold text-[#1D4ED8]">Termurah</span>
        }
      />

      <div className="px-6">
        <div className="flex items-center justify-between gap-3 rounded-[16px] border border-[#EDF1F6] bg-[#F7FAFC] px-4 py-3.5">
          <div className="min-w-0">
            <p className="text-[11.5px] font-bold text-ink">{productLine}</p>
            <p className="mt-1 text-[10px] font-medium text-body">{subLine}</p>
          </div>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8A97A8" strokeWidth="1.8" className="shrink-0">
            <circle cx="12" cy="12" r="8" />
            <path d="M12 7.5V12l3 1.8" />
          </svg>
        </div>

        {loading ? (
          <p className="mt-6 text-center text-[11.5px] font-medium text-muted">Memuat penawaran…</p>
        ) : rows.length === 0 ? (
          <div className="mt-6 rounded-[18px] border border-dashed border-[#D5DDE7] bg-[#F9FBFD] px-5 py-8 text-center">
            <p className="text-[13px] font-bold text-ink">Belum ada penawaran masuk</p>
            <p className="mt-1.5 text-[11px] font-medium text-muted">
              RFQ sudah dibroadcast. Penawaran supplier muncul di sini.
            </p>
            <button
              onClick={() => nav("/")}
              className="mt-4 rounded-full bg-chip px-4 py-2 text-[11.5px] font-semibold text-ink"
            >
              Kembali ke Beranda
            </button>
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            {rows.map((q) => {
              const on = q.id === picked;
              const best = q.id === bestId;
              const nama = q.suppliers?.nama || "Supplier";
              const initial = nama.replace(/^Supplier\s+/i, "").slice(0, 2).toUpperCase();
              const ongkir = Number(q.ongkir) || 0;
              const termChip = Number(q.termin_hari) > 0 ? `Termin ${q.termin_hari} hr` : "Tunai";
              return (
                <button
                  key={q.id}
                  onClick={() => rfq.status !== "selesai" && setPicked(q.id)}
                  className={`relative w-full rounded-[20px] border px-4 py-4 text-left ${
                    on ? "border-brand bg-[#F7FDF9]" : "border-[#E7ECF2] bg-white"
                  }`}
                >
                  {best ? (
                    <span className="absolute -top-3 right-6 rounded-full bg-brand px-4 py-[5px] text-[9.5px] font-extrabold tracking-[0.02em] text-white">
                      TERBAIK
                    </span>
                  ) : null}

                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] text-[12px] font-extrabold ${
                          best ? "bg-[#ECFDF5] text-brand-dark" : "bg-[#EFF6FF] text-[#1D4ED8]"
                        }`}
                      >
                        {initial}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-extrabold text-ink">{nama}</p>
                        <div className="mt-1 flex items-center gap-1.5">
                          <Shield />
                          <span className="text-[9.5px] font-semibold text-brand-dark">
                            {q.suppliers?.status_verifikasi === "terverifikasi" ? "Terverifikasi" : "Belum terverifikasi"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <span
                      className={`mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full ${
                        on ? "bg-brand" : "border border-[#D5DDE7] bg-white"
                      }`}
                    >
                      {on ? <Check /> : null}
                    </span>
                  </div>

                  <div className="mt-3 flex items-end justify-between gap-3">
                    <p className={`text-[11.5px] font-semibold ${on ? "text-brand-dark/80" : "text-muted"}`}>
                      {rupiah(q.harga_per_kg)} / {rfq.satuan}
                    </p>
                    <p className={`text-[18px] font-extrabold tracking-tight ${on ? "text-brand-dark" : "text-ink"}`}>
                      {rupiah(q.total)}
                    </p>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <Chip tone={on && best ? "green" : "gray"}>{termChip}</Chip>
                    <Chip tone="gray">{`Lead ${q.lead_hari} hr`}</Chip>
                    <Chip tone={ongkir > 0 ? "amber" : "greenSoft"}>
                      {ongkir > 0 ? `Ongkir ${ribu(ongkir)}` : "Ongkir Rp0"}
                    </Chip>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {error ? <p className="mt-3 text-[11px] font-semibold text-red-600">{error}</p> : null}

        <p className="mt-3 text-[9.5px] font-medium text-muted">Total sudah termasuk ongkir & biaya termin.</p>

        <div className="mt-5">
          <button
            onClick={pilih}
            disabled={!pickedRow || saving}
            className="w-full rounded-[18px] bg-brand px-5 py-[14px] shadow-[0_10px_20px_rgba(22,163,74,0.20)] disabled:opacity-50"
          >
            <span className="block text-[14.5px] font-extrabold text-white">
              {saving ? "Memproses…" : rfq?.status === "selesai" ? "Lihat PO" : pickedRow ? `Pilih ${pickedRow.suppliers?.nama || "supplier"} & Lanjut` : "Pilih penawaran"}
            </span>
            <span className="mt-1 block text-[10px] font-semibold text-[#DCFCE7]">
              {pickedRow
                ? `Total ${rupiah(pickedRow.total)}${hemat > 0 ? ` · hemat ${rupiah(hemat)}` : ""}`
                : "Belum ada penawaran"}
            </span>
          </button>
        </div>
        <div className="h-[96px]" />
      </div>
    </AppShell>
  );
}

function Chip({ children, tone }) {
  const tones = {
    green: "bg-[#ECFDF5] text-brand-dark",
    greenSoft: "bg-[#ECFDF5] text-brand-dark",
    gray: "bg-[#F4F7FA] text-body",
    amber: "bg-[#FFF7ED] text-[#B45309]",
  };
  return (
    <span className={`inline-flex rounded-full px-3 py-[5px] text-[9.5px] font-bold ${tones[tone] || tones.gray}`}>
      {children}
    </span>
  );
}

function Shield() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#16A34A" strokeWidth="1.8">
      <path d="M12 2.8 19.5 6v6.2c0 4.6-3.1 7.9-7.5 9-4.4-1.1-7.5-4.4-7.5-9V6z" />
      <path d="m9 12 2 2 4-5" />
    </svg>
  );
}

function Check() {
  return (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.4">
      <path d="m5 12.4 4.6 4.6L19 7.4" />
    </svg>
  );
}
