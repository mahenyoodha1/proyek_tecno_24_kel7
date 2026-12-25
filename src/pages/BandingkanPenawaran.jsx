import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AppShell, ScreenHeader, BottomCta, Chip, Skeleton, EmptyState, VerifiedBadge } from "../components/Shell";
import { supabase } from "../lib/supabase";
import { rupiah, angka } from "../lib/api";
import { useToast } from "../lib/toast";

const ribu = (n) => {
  const v = Number(n) || 0;
  return v >= 1000 ? `${Math.round(v / 1000)}rb` : rupiah(v);
};

export default function BandingkanPenawaran() {
  const { rfqId } = useParams();
  const nav = useNavigate();
  const { showToast } = useToast();

  const [rfq, setRfq] = useState(null);
  const [rows, setRows] = useState([]);
  const [picked, setPicked] = useState(null);
  const [sortBy, setSortBy] = useState("termurah");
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
            "id, harga_per_kg, termin_hari, lead_hari, moq_kg, ongkir, total, catatan, status, supplier_id, suppliers(nama, status_verifikasi)"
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

  const sortedRows = useMemo(() => {
    const list = [...rows];
    if (sortBy === "tercepat") {
      list.sort((a, b) => Number(a.lead_hari || 999) - Number(b.lead_hari || 999));
    } else if (sortBy === "termin") {
      list.sort((a, b) => Number(b.termin_hari || 0) - Number(a.termin_hari || 0));
    } else {
      list.sort((a, b) => Number(a.total || 0) - Number(b.total || 0));
    }
    return list;
  }, [rows, sortBy]);

  const bestId = useMemo(() => {
    if (!rows.length) return null;
    return rows.reduce((min, q) => (Number(q.total) < Number(min.total) ? q : min), rows[0]).id;
  }, [rows]);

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

      showToast("Pemenang dipilih! Draft PO berhasil dibuat.");
      nav(`/po/confirm?quote=${picked}`);
    } catch (e) {
      setError(e.message || "Gagal memilih penawaran.");
    } finally {
      setSaving(false);
    }
  }

  const pickedRow = rows.find((r) => r.id === picked) || null;
  const maxTotal = rows.length > 1 ? Math.max(...rows.map((r) => Number(r.total) || 0)) : 0;
  const hemat = pickedRow && maxTotal > Number(pickedRow.total) ? maxTotal - Number(pickedRow.total) : 0;

  const isClosed = rfq?.status === "selesai";
  const satuan = rfq?.satuan || "kg";
  const title = rows.length ? `${rows.length} Penawaran` : "Penawaran";
  const productLine = rfq ? `${rfq.produk} · ${angka(rfq.qty_kg)} ${satuan}` : "—";
  const subLine = rfq
    ? `Kirim ke ${rfq.kota_kirim}${
        rfq.deadline
          ? ` · batas ${new Date(rfq.deadline).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}`
          : ""
      }`
    : "";

  return (
    <AppShell active="rfq" onNavigate={(p) => nav(p)} hasCta={rows.length > 0}>
      <ScreenHeader
        title={title}
        subtitle="Perbandingan Total Cost of Ownership (TCO)"
        back
        onBack={() => nav("/")}
        right={
          rfq ? (
            <Chip tone={isClosed ? "green" : "blue"} dot>
              {isClosed ? "Selesai" : "Aktif"}
            </Chip>
          ) : null
        }
      />

      <div className="px-5">
        {/* RFQ Summary Card */}
        <div className="flex items-center justify-between gap-3 rounded-[18px] border border-line bg-mist px-4 py-3.5">
          <div className="min-w-0">
            <p className="truncate text-[13px] font-extrabold text-ink">{productLine}</p>
            <p className="mt-1 truncate text-[11px] font-medium text-body">{subLine}</p>
          </div>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-white text-muted shadow-xs">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
              <circle cx="12" cy="12" r="8" />
              <path d="M12 7.5V12l3 1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>

        {/* Sort pills */}
        {!loading && rows.length > 1 ? (
          <div className="mt-3.5 flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-muted">Urutkan:</span>
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
              {[
                { id: "termurah", label: "Termurah" },
                { id: "tercepat", label: "Tercepat" },
                { id: "termin", label: "Termin lama" },
              ].map((s) => {
                const on = sortBy === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSortBy(s.id)}
                    className={`shrink-0 rounded-full px-3 py-1.5 text-[10.5px] font-bold transition-all ${
                      on ? "bg-blue-soft text-blue-dark ring-1 ring-blue/20" : "bg-chip text-body hover:bg-slate-200/70"
                    }`}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {loading ? (
          <div className="mt-4 space-y-3">
            <Skeleton className="h-[154px] w-full rounded-[20px]" />
            <Skeleton className="h-[154px] w-full rounded-[20px]" />
          </div>
        ) : rows.length === 0 ? (
          <div className="mt-5">
            <EmptyState
              icon={
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                  <path d="M6.5 3.5h7l5 5v12a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-16a1 1 0 0 1 1-1z" strokeLinejoin="round" />
                  <path d="M13.5 3.5v5h5M9 13.5h6M9 17h4" strokeLinecap="round" />
                </svg>
              }
              title="Belum ada penawaran masuk"
              description="RFQ sudah dibroadcast ke supplier terverifikasi. Untuk uji demo, Anda dapat masuk ke Panel Supplier dan mengirim penawaran."
              actionLabel="Buka Panel Supplier"
              onAction={() => nav("/supplier/rfq")}
              secondaryLabel="Ke Beranda"
              onSecondary={() => nav("/")}
            />
          </div>
        ) : (
          <div className="mt-4 space-y-3.5">
            {sortedRows.map((q) => {
              const on = q.id === picked;
              const best = q.id === bestId;
              const chosen = q.status === "dipilih";
              const nama = q.suppliers?.nama || "Supplier";
              const initial = nama.replace(/^Supplier\s+/i, "").replace(/^PT\s+/i, "").slice(0, 2).toUpperCase();
              const ongkir = Number(q.ongkir) || 0;
              const subtotalBarang = Math.round((Number(q.harga_per_kg) || 0) * (Number(rfq?.qty_kg) || 0));
              const termChip = Number(q.termin_hari) > 0 ? `Termin ${q.termin_hari} hr` : "Tunai";

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => !isClosed && setPicked(q.id)}
                  className={`relative w-full rounded-[20px] border px-4 py-4 text-left transition-all duration-150 ${
                    on
                      ? "border-brand bg-mint ring-2 ring-brand/15 shadow-[0_8px_24px_rgba(22,163,74,0.10)]"
                      : "border-line bg-white shadow-[0_2px_8px_rgba(11,18,32,0.03)] hover:border-slate-300"
                  } ${isClosed && !chosen ? "opacity-60" : ""}`}
                >
                  {chosen ? (
                    <span className="absolute -top-2.5 right-5 rounded-full bg-deep px-3 py-1 text-[9.5px] font-extrabold tracking-[0.04em] text-white shadow-xs">
                      DIPILIH
                    </span>
                  ) : best ? (
                    <span className="absolute -top-2.5 right-5 inline-flex items-center gap-1 rounded-full bg-brand px-3 py-1 text-[9.5px] font-extrabold tracking-[0.04em] text-white shadow-xs">
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
                        <path d="m12 2.5 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3 6.2 20.4l1.1-6.5-4.7-4.6 6.5-.9L12 2.5Z" />
                      </svg>
                      TERBAIK
                    </span>
                  ) : null}

                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] text-[12.5px] font-extrabold ${
                          on || best ? "bg-soft text-brand-dark" : "bg-blue-soft text-blue-dark"
                        }`}
                      >
                        {initial}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[13.5px] font-extrabold text-ink">{nama}</p>
                        <div className="mt-1">
                          {q.suppliers?.status_verifikasi === "terverifikasi" ? (
                            <VerifiedBadge compact />
                          ) : (
                            <span className="text-[10px] font-semibold text-muted">Belum terverifikasi</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full transition-colors ${
                        on ? "bg-brand text-white" : "border-2 border-slate-300 bg-white"
                      }`}
                    >
                      {on ? (
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                          <path d="m5 12.4 4.6 4.6L19 7.4" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      ) : null}
                    </span>
                  </div>

                  <div className="mt-3.5 flex items-baseline justify-between gap-3">
                    <p className={`tnum text-[12px] font-semibold ${on ? "text-brand-dark/85" : "text-muted"}`}>
                      {rupiah(q.harga_per_kg)} / {satuan}
                    </p>
                    <p className={`tnum text-[19px] font-extrabold tracking-tight ${on ? "text-brand-dark" : "text-ink"}`}>
                      {rupiah(q.total)}
                    </p>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <Chip tone={on && best ? "green" : "gray"}>{termChip}</Chip>
                    <Chip tone="gray">{`Lead ${q.lead_hari} hr`}</Chip>
                    <Chip tone={ongkir > 0 ? "amber" : "green"}>
                      {ongkir > 0 ? `Ongkir ${ribu(ongkir)}` : "Ongkir Rp0"}
                    </Chip>
                  </div>

                  {/* TCO mini breakdown on selected card */}
                  {on ? (
                    <div className="mt-3.5 rounded-[13px] bg-white/90 px-3 py-2.5 text-[10.5px] ring-1 ring-brand/15">
                      <div className="flex items-center justify-between text-body">
                        <span>Subtotal barang</span>
                        <span className="tnum font-bold text-ink">{rupiah(subtotalBarang)}</span>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-body">
                        <span>Ongkir pengiriman</span>
                        <span className="tnum font-bold text-ink">{rupiah(ongkir)}</span>
                      </div>
                      {q.catatan ? (
                        <p className="mt-2 border-t border-line pt-1.5 font-medium text-muted">
                          Catatan: {q.catatan}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </button>
              );
            })}
          </div>
        )}

        {error ? (
          <p className="mt-3 rounded-[14px] bg-red-soft px-3.5 py-2.5 text-[11.5px] font-semibold text-red">{error}</p>
        ) : null}

        {rows.length > 0 ? (
          <p className="mt-3.5 text-center text-[10.5px] font-medium text-muted">
            Total TCO sudah termasuk harga barang, ongkir & termin.
          </p>
        ) : null}
      </div>

      {rows.length > 0 ? (
        <BottomCta
          onClick={pilih}
          disabled={!pickedRow || saving}
          loading={saving}
          hint={
            pickedRow
              ? `Total ${rupiah(pickedRow.total)}${hemat > 0 ? ` · hemat ${rupiah(hemat)}` : ""}`
              : undefined
          }
        >
          {saving
            ? "Memproses PO…"
            : isClosed
              ? "Lihat Purchase Order (PO)"
              : pickedRow
                ? `Pilih ${pickedRow.suppliers?.nama || "Supplier"} & Lanjut`
                : "Pilih penawaran"}
        </BottomCta>
      ) : null}
    </AppShell>
  );
}
