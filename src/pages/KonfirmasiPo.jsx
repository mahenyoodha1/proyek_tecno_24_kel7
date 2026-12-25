import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AppShell, ScreenHeader, BottomCta, Chip, Skeleton, EmptyState, VerifiedBadge } from "../components/Shell";
import { supabase } from "../lib/supabase";
import { listPurchaseOrders, rupiah, angka, terminLabel } from "../lib/api";
import { useToast } from "../lib/toast";

export default function KonfirmasiPo() {
  const nav = useNavigate();
  const { pathname } = useLocation();
  const { poId } = useParams();
  const [params] = useSearchParams();
  const quoteId = params.get("quote");
  const { showToast } = useToast();

  const isListMode = pathname === "/orders" && !quoteId && !poId;

  const [po, setPo] = useState(null);
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState("semua");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;

    async function load() {
      if (!supabase) {
        if (alive) {
          setError("Supabase belum dikonfigurasi (.env).");
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      setError("");

      try {
        if (isListMode) {
          const { data, error: e } = await listPurchaseOrders();
          if (e) throw e;
          if (alive) setOrders(data || []);
          return;
        }

        let query = supabase
          .from("purchase_orders")
          .select(
            "id, nomor_po, status, approval_level, created_at, quote_id, " +
              "quotes(id, harga_per_kg, termin_hari, lead_hari, moq_kg, ongkir, total, status, " +
              "  suppliers(nama, nib, rekening, status_verifikasi)), " +
              "rfqs(id, produk, qty_kg, satuan, kota_kirim)"
          );

        if (poId) {
          query = query.eq("id", poId);
        } else if (quoteId) {
          query = query.eq("quote_id", quoteId);
        } else {
          query = query.order("created_at", { ascending: false }).limit(1);
        }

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
  }, [isListMode, poId, quoteId]);

  const filteredOrders = useMemo(() => {
    if (filter === "draft") return orders.filter((o) => o.status === "draft");
    if (filter === "dikirim") return orders.filter((o) => o.status !== "draft");
    return orders;
  }, [orders, filter]);

  const totalOrdersValue = useMemo(
    () => orders.reduce((sum, o) => sum + Number(o.quotes?.total || 0), 0),
    [orders]
  );

  async function konfirmasi() {
    if (!po) return;
    setSaving(true);
    setError("");
    const { error: e } = await supabase.from("purchase_orders").update({ status: "dikirim" }).eq("id", po.id);
    if (e) {
      setError(e.message || "Gagal mengonfirmasi PO.");
    } else {
      setPo((v) => ({ ...v, status: "dikirim" }));
      showToast(`PO ${po.nomor_po || ""} berhasil dikonfirmasi!`);
    }
    setSaving(false);
  }

  async function salinRekening(rek) {
    if (!rek) return;
    try {
      await navigator.clipboard.writeText(rek);
      showToast("Nomor rekening disalin");
    } catch {
      showToast("Gagal menyalin rekening", "error");
    }
  }

  // ---------- MODE DAFTAR ORDER / RIWAYAT PO (/orders) ----------
  if (isListMode) {
    return (
      <AppShell active="order" onNavigate={(p) => nav(p)} hasCta={false}>
        <ScreenHeader
          title="Riwayat Order & PO"
          subtitle="Pantau draft dan Purchase Order terbit"
          back
          onBack={() => nav("/")}
        />

        <div className="px-5">
          {/* Summary Banner */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-[18px] border border-line bg-mist p-3.5">
              <p className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-muted">Total PO</p>
              <p className="tnum mt-1 text-[20px] font-extrabold text-ink">{orders.length}</p>
            </div>
            <div className="rounded-[18px] border border-brand/20 bg-soft/75 p-3.5">
              <p className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-brand-dark">Total Nilai</p>
              <p className="tnum mt-1 truncate text-[16px] font-extrabold text-deep">{rupiah(totalOrdersValue)}</p>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="mt-4 flex gap-1.5">
            {[
              { id: "semua", label: "Semua" },
              { id: "draft", label: "Draft" },
              { id: "dikirim", label: "Dikonfirmasi" },
            ].map((t) => {
              const on = filter === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFilter(t.id)}
                  className={`rounded-full px-3.5 py-1.5 text-[11px] font-bold transition-all ${
                    on ? "bg-ink text-white shadow-xs" : "bg-chip text-body hover:bg-slate-200/70"
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          {error ? (
            <p className="mt-3 rounded-[14px] bg-red-soft px-3.5 py-2.5 text-[11.5px] font-semibold text-red">{error}</p>
          ) : null}

          <div className="mt-3.5 space-y-2.5">
            {loading ? (
              <>
                <Skeleton className="h-[110px] w-full rounded-[18px]" />
                <Skeleton className="h-[110px] w-full rounded-[18px]" />
              </>
            ) : filteredOrders.length === 0 ? (
              <EmptyState
                icon={
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                    <path d="M5 8h14l-1 12.5H6z" strokeLinejoin="round" />
                    <path d="M9 8V6a3 3 0 0 1 6 0v2" strokeLinecap="round" />
                  </svg>
                }
                title={orders.length === 0 ? "Belum ada Purchase Order" : "Tidak ada PO pada filter ini"}
                description={
                  orders.length === 0
                    ? "Buat RFQ dan pilih penawaran terbaik untuk menerbitkan draft Purchase Order secara otomatis."
                    : "Ubah filter di atas untuk melihat riwayat PO lainnya."
                }
                actionLabel={orders.length === 0 ? "Buka Katalog" : "Tampilkan Semua"}
                onAction={() => (orders.length === 0 ? nav("/katalog") : setFilter("semua"))}
              />
            ) : (
              filteredOrders.map((item) => {
                const draft = item.status === "draft";
                const satuan = item.rfqs?.satuan || "kg";
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => nav(`/po/${item.id}`)}
                    className="group w-full rounded-[18px] border border-line bg-white p-4 text-left shadow-[0_2px_8px_rgba(11,18,32,0.025)] transition-all hover:border-brand/40 hover:shadow-[0_8px_20px_rgba(11,18,32,0.06)] active:scale-[0.99]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="tnum text-[10.5px] font-bold text-muted">{item.nomor_po || "DRAFT PO"}</p>
                        <p className="mt-0.5 truncate text-[14px] font-extrabold text-ink">
                          {item.rfqs?.produk || "Produk"}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] font-medium text-body">
                          {item.quotes?.suppliers?.nama || "Supplier"} · {angka(item.rfqs?.qty_kg)} {satuan}
                        </p>
                      </div>
                      <Chip tone={draft ? "amber" : "green"} dot>
                        {draft ? "Draft" : "Dikirim"}
                      </Chip>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-line/70 pt-2.5">
                      <span className="text-[10.5px] font-medium text-muted">
                        {item.created_at
                          ? new Date(item.created_at).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })
                          : "-"}
                      </span>
                      <span className="tnum text-[14px] font-extrabold text-brand-dark">
                        {rupiah(item.quotes?.total)}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </AppShell>
    );
  }

  // ---------- MODE DETAIL & KONFIRMASI PO ----------
  if (loading) {
    return (
      <AppShell active="order" onNavigate={(p) => nav(p)} hasCta={false}>
        <ScreenHeader title="Konfirmasi PO" back onBack={() => nav("/orders")} />
        <div className="space-y-3 px-5">
          <Skeleton className="h-[92px] w-full rounded-[18px]" />
          <Skeleton className="h-[104px] w-full rounded-[18px]" />
          <Skeleton className="h-[180px] w-full rounded-[18px]" />
        </div>
      </AppShell>
    );
  }

  if (!po) {
    return (
      <AppShell active="order" onNavigate={(p) => nav(p)} hasCta={false}>
        <ScreenHeader title="Konfirmasi PO" back onBack={() => nav("/orders")} />
        <div className="px-5 pt-2">
          <EmptyState
            title="PO belum tersedia"
            description={error || "Pilih penawaran pemenang terlebih dahulu di halaman bandingkan penawaran."}
            actionLabel="Lihat Riwayat Order"
            onAction={() => nav("/orders")}
            secondaryLabel="Ke Beranda"
            onSecondary={() => nav("/")}
          />
        </div>
      </AppShell>
    );
  }

  const quote = po.quotes;
  const supplier = quote.suppliers;
  const rfq = po.rfqs;
  const satuan = rfq.satuan || "kg";

  const qty = Number(rfq.qty_kg) || 0;
  const hargaPerUnit = Number(quote.harga_per_kg) || 0;
  const ongkir = Number(quote.ongkir) || 0;
  const subtotal = qty * hargaPerUnit;
  const biayaTermin = Math.max(0, Number(quote.total) - subtotal - ongkir);

  const verified = supplier.status_verifikasi === "terverifikasi";
  const isDraft = po.status === "draft";

  const initial = supplier.nama
    .replace(/^Supplier\s+/i, "")
    .replace(/^PT\s+/i, "")
    .slice(0, 2)
    .toUpperCase();

  const rows = [
    { label: "Subtotal barang", value: rupiah(subtotal) },
    { label: "Ongkir pengiriman", value: rupiah(ongkir) },
    { label: "Biaya termin", value: rupiah(biayaTermin) },
  ];

  const flow = ["PO dibuat", "Konfirmasi", "Invoice terbit"];
  const doneCount = isDraft ? 1 : 2;

  return (
    <AppShell active="order" onNavigate={(p) => nav(p)} hasCta>
      <ScreenHeader
        title="Konfirmasi PO"
        subtitle={po.nomor_po || "Draft Purchase Order"}
        back
        onBack={() => (rfq?.id ? nav(`/rfq/${rfq.id}/quotes`) : nav("/orders"))}
        right={
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => window.print()}
              aria-label="Cetak ringkasan PO"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-chip text-ink transition-colors hover:bg-slate-200/80"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                <rect x="6" y="14" width="12" height="7" rx="1" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => nav("/orders")}
              className="rounded-full bg-chip px-3 py-2 text-[10.5px] font-bold text-body hover:bg-slate-200/80"
            >
              Semua PO
            </button>
          </div>
        }
      />

      <div className="px-5">
        {/* Supplier card */}
        <div className="rounded-[20px] border border-line bg-white p-4 shadow-[0_2px_8px_rgba(11,18,32,0.03)]">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-soft text-[13px] font-extrabold text-brand-dark">
              {initial}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] font-extrabold text-ink">{supplier.nama}</p>
              <div className="mt-1">
                {verified ? (
                  <VerifiedBadge label="NIB & NPWP terverifikasi" compact />
                ) : (
                  <span className="text-[10.5px] font-semibold text-amber">Belum terverifikasi</span>
                )}
              </div>
              <div className="mt-1.5 flex items-center gap-1.5">
                <p className="tnum truncate text-[10.5px] font-medium text-muted">
                  {supplier.rekening ? `Rek. ${supplier.rekening}` : "Rekening belum diisi"}
                </p>
                {supplier.rekening ? (
                  <button
                    type="button"
                    onClick={() => salinRekening(supplier.rekening)}
                    className="no-print shrink-0 rounded bg-chip px-1.5 py-0.5 text-[9.5px] font-bold text-body hover:bg-slate-200"
                  >
                    Salin
                  </button>
                ) : null}
              </div>
            </div>
            <Chip tone={isDraft ? "amber" : "green"} dot>
              {isDraft ? "DRAFT" : "DIKIRIM"}
            </Chip>
          </div>
        </div>

        {/* Rincian pesanan */}
        <div className="mt-4">
          <h2 className="text-[12.5px] font-extrabold text-ink">Rincian pesanan</h2>
          <div className="mt-2 rounded-[18px] border border-line bg-white p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-mist text-brand-dark ring-1 ring-line">
                <BoxIcon />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-extrabold text-ink">{rfq.produk}</p>
                <p className="tnum mt-1 text-[11px] font-semibold text-body">
                  {angka(qty)} {satuan} × {rupiah(hargaPerUnit)}
                </p>
                <p className="mt-0.5 text-[10px] font-medium text-muted">
                  MOQ {angka(quote.moq_kg)} {satuan} · Lead {quote.lead_hari} hr · Kirim ke {rfq.kota_kirim}
                </p>
              </div>
              <p className="tnum shrink-0 text-[13.5px] font-extrabold text-ink">{rupiah(subtotal)}</p>
            </div>
          </div>
        </div>

        {/* Rincian biaya */}
        <div className="mt-3 rounded-[18px] border border-line bg-white p-4">
          <div className="space-y-3">
            {rows.map((r, i) => (
              <div key={r.label}>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[12px] font-medium text-body">{r.label}</span>
                  <span className="tnum text-[12px] font-bold text-ink">{r.value}</span>
                </div>
                {i < rows.length - 1 ? <div className="mt-3 h-px bg-line/70" /> : null}
              </div>
            ))}
          </div>

          <div className="mt-4 flex items-baseline justify-between gap-4 border-t border-line pt-3.5">
            <span className="text-[12.5px] font-extrabold text-ink">Total dibayar</span>
            <span className="tnum text-[22px] font-extrabold tracking-tight text-brand-dark">
              {rupiah(quote.total)}
            </span>
          </div>

          <div className="mt-3 flex items-center justify-between gap-4">
            <span className="text-[11px] font-semibold text-muted">Termin pembayaran</span>
            <Chip tone="green">{terminLabel(quote.termin_hari)}</Chip>
          </div>
        </div>

        {/* Alur dokumen */}
        <div className="mt-4 rounded-[18px] border border-line bg-white p-4">
          <p className="text-[12px] font-extrabold text-ink">Alur dokumen</p>
          <div className="mt-3.5 flex items-center">
            {flow.map((f, i) => {
              const done = i < doneCount;
              return (
                <div key={f} className="flex flex-1 items-center last:flex-none">
                  <div className="flex flex-col items-center gap-1.5">
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-extrabold transition-colors ${
                        done
                          ? "bg-brand text-white shadow-xs"
                          : "border-2 border-slate-200 bg-white text-muted"
                      }`}
                    >
                      {done ? (
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                          <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      ) : (
                        i + 1
                      )}
                    </span>
                    <span className={`whitespace-nowrap text-[9.5px] font-bold ${done ? "text-ink" : "text-muted"}`}>
                      {f}
                    </span>
                  </div>
                  {i < flow.length - 1 ? (
                    <div
                      className={`mx-2 -mt-4 h-[2px] flex-1 rounded-full ${
                        i < doneCount - 1 ? "bg-brand" : "bg-line"
                      }`}
                    />
                  ) : null}
                </div>
              );
            })}
          </div>

          {isDraft ? (
            <div className="mt-4 flex items-start gap-2.5 rounded-[13px] bg-amber-soft px-3.5 py-2.5">
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#B45309"
                strokeWidth="2"
                className="mt-0.5 shrink-0"
              >
                <path d="M12 3.5 22 20.5H2L12 3.5Z" strokeLinejoin="round" />
                <path d="M12 9.5v4.5M12 17.4v.5" strokeLinecap="round" />
              </svg>
              <p className="text-[10.5px] font-semibold leading-relaxed text-amber">
                PO masih berstatus draft — klik tombol di bawah untuk mengonfirmasi dan menerbitkan nomor PO resmi.
              </p>
            </div>
          ) : (
            <div className="mt-4 flex items-center justify-between gap-4 rounded-[13px] bg-soft/80 px-3.5 py-2.5 ring-1 ring-brand/15">
              <div className="min-w-0">
                <p className="tnum text-[11px] font-extrabold text-deep">{po.nomor_po}</p>
                <p className="mt-0.5 text-[10px] font-medium text-brand-dark">
                  Terbit{" "}
                  {new Date(po.created_at).toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
              </div>
              <Chip tone="white">Approval Lv.{po.approval_level}</Chip>
            </div>
          )}
        </div>

        {error ? (
          <p className="mt-3 rounded-[14px] bg-red-soft px-3.5 py-2.5 text-[11.5px] font-semibold text-red">{error}</p>
        ) : null}
      </div>

      <BottomCta
        onClick={isDraft ? konfirmasi : () => nav("/")}
        disabled={saving}
        loading={saving}
        sub={isDraft ? "Pembayaran & invoice otomatis tersedia pada rilis berikutnya" : "PO telah dikonfirmasi dan tersimpan"}
      >
        {saving ? "Mengonfirmasi PO…" : isDraft ? "Konfirmasi & Terbitkan PO" : "Selesai · Kembali ke Beranda"}
      </BottomCta>
    </AppShell>
  );
}

function BoxIcon() {
  return (
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
      <path d="M4 7.5 12 3l8 4.5-8 4.5L4 7.5Z" strokeLinejoin="round" />
      <path d="M4 7.5V16.5L12 21l8-4.5V7.5M12 12v9" strokeLinejoin="round" />
    </svg>
  );
}
