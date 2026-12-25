import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AppShell, ScreenHeader, BottomCta, Skeleton, Chip } from "../components/Shell";
import { BottomSheet } from "../components/Modal";
import { rfqDraft } from "../lib/data";
import { getProduk, listProduk, listSupplierTerverifikasi, rupiah, angka, terminLabel } from "../lib/api";
import { supabase } from "../lib/supabase";
import { SATUAN, normSatuan } from "../lib/validate";
import { useToast } from "../lib/toast";

const TERM_DAYS = {
  Tunai: 0,
  "14 hari": 14,
  "30 hari": 30,
  "45 hari": 45,
};

const QUICK_CITIES = ["Magelang", "Semarang", "Yogyakarta", "Solo", "Kudus"];

function isoOffsetDays(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function BuatRfq() {
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const produkId = sp.get("produk");
  const { showToast } = useToast();

  const [term, setTerm] = useState(rfqDraft.activeTerm);
  const [qty, setQty] = useState(500);
  const [kota, setKota] = useState(rfqDraft.city);
  const [deadline, setDeadline] = useState(() => isoOffsetDays(7));
  const [minDeadline] = useState(() => isoOffsetDays(1));
  const [barang, setBarang] = useState(null);
  const [ready, setReady] = useState(false);
  const [suppliers, setSuppliers] = useState([]);
  const [suppliersReady, setSuppliersReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Quick product switcher sheet
  const [pickerOpen, setPickerOpen] = useState(false);
  const [katalogList, setKatalogList] = useState([]);
  const [loadingKatalog, setLoadingKatalog] = useState(false);

  useEffect(() => {
    let alive = true;

    async function loadProduk() {
      if (!produkId) {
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
        const moqVal = Number(data.moq) || 0;
        const unit = normSatuan(data.satuan || "kg");
        setQty(unit === "kL" ? Math.max(1, moqVal) : Math.max(100, moqVal));

        const terminVal = Number(data.termin_hari);
        const mappedTerm = terminVal === 0 ? "Tunai" : `${terminVal} hari`;
        setTerm(Object.hasOwn(TERM_DAYS, mappedTerm) ? mappedTerm : rfqDraft.activeTerm);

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

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { data, error: e } = await listSupplierTerverifikasi();
        if (!alive) return;
        if (e) throw e;
        setSuppliers(data || []);
      } catch (e) {
        if (alive) setError(e.message || "Gagal mengambil daftar supplier.");
      } finally {
        if (alive) setSuppliersReady(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  async function openProductPicker() {
    setPickerOpen(true);
    if (katalogList.length > 0) return;
    setLoadingKatalog(true);
    const { data } = await listProduk();
    setKatalogList(data || []);
    setLoadingKatalog(false);
  }

  const moq = Number(barang?.moq) || 0;
  const minQty = Math.max(1, moq);
  const namaBarang = barang?.nama || rfqDraft.product;
  const satuan = normSatuan(barang?.satuan || "kg");
  const step = satuan === "kL" ? 1 : 100;
  const harga = Number(barang?.harga) || 0;
  const estTotal = Math.round((Number.isFinite(qty) ? qty : 0) * harga);

  const supplierLine = barang
    ? `Harga akun ${rupiah(barang.harga)}/${satuan} · MOQ ${angka(barang.moq)} ${satuan} · lead ${barang.lead_hari} hr`
    : rfqDraft.supplierLine;

  const parsedDeadline = deadline ? new Date(`${deadline}T00:00:00`) : null;
  const deadlineLabel =
    parsedDeadline && !Number.isNaN(parsedDeadline.getTime())
      ? parsedDeadline.toLocaleDateString("id-ID", { day: "numeric", month: "short" })
      : "-";
  const deadlineYear =
    parsedDeadline && !Number.isNaN(parsedDeadline.getTime()) ? parsedDeadline.getFullYear() : "";

  const formReady =
    ready &&
    suppliersReady &&
    barang !== null &&
    suppliers.length > 0 &&
    Boolean(supabase);

  const detailComplete = Boolean(barang) && Number.isFinite(qty) && qty >= minQty && Boolean(kota.trim());

  const ctaLabel = loading
    ? "Mengirim RFQ…"
    : suppliers.length > 0
      ? `Broadcast ke ${suppliers.length} Supplier`
      : "Kirim RFQ";

  const quickAdds = satuan === "kL" ? [1, 5, 10] : [100, 500, 1000];

  return (
    <AppShell active="rfq" onNavigate={nav} hasCta>
      <ScreenHeader
        title="Buat RFQ"
        subtitle="Satu permintaan ke semua supplier terverifikasi"
        back
        onBack={() => nav(-1)}
      />

      <div className="px-5">
        {/* Dynamic 3-step indicator */}
        <div className="flex items-center gap-1.5">
          <Step n="1" label="Barang" state={barang ? "done" : "active"} />
          <div className={`h-px flex-1 ${barang ? "bg-brand/40" : "bg-line"}`} />
          <Step n="2" label="Detail" state={barang ? (detailComplete ? "done" : "active") : "idle"} />
          <div className={`h-px flex-1 ${detailComplete ? "bg-brand/40" : "bg-line"}`} />
          <Step n="3" label="Kirim" state={detailComplete && formReady ? "active" : "idle"} />
        </div>

        {!ready ? (
          <div className="mt-4 space-y-3">
            <Skeleton className="h-[88px] w-full rounded-[18px]" />
            <Skeleton className="h-[112px] w-full rounded-[18px]" />
            <div className="grid grid-cols-2 gap-2.5">
              <Skeleton className="h-[92px] rounded-[18px]" />
              <Skeleton className="h-[92px] rounded-[18px]" />
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {/* Barang card (interactive switcher!) */}
            <button
              type="button"
              onClick={openProductPicker}
              className="group w-full rounded-[18px] border border-line bg-white px-4 py-3.5 text-left shadow-[0_2px_8px_rgba(11,18,32,0.025)] transition-all hover:border-brand/40 active:scale-[0.99]"
            >
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-muted">Barang terpilih</p>
                <span className="text-[10.5px] font-bold text-brand-dark">Ganti</span>
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-[14.5px] font-extrabold text-ink">{namaBarang}</p>
                  <p className="tnum mt-1 text-[11px] font-medium leading-relaxed text-muted">{supplierLine}</p>
                </div>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#7B8A9E"
                  strokeWidth="2"
                  className="shrink-0 transition-transform group-hover:translate-x-0.5"
                >
                  <path d="m9 6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </button>

            {/* Jumlah card */}
            <div className="rounded-[18px] border border-line bg-white px-4 py-3.5 shadow-[0_2px_8px_rgba(11,18,32,0.025)]">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-muted">Jumlah kebutuhan</p>
                <span className="tnum text-[10.5px] font-semibold text-muted">
                  Min. {angka(minQty)} {satuan}
                </span>
              </div>

              <div className="mt-2 flex items-center justify-between gap-3">
                <label className="flex items-baseline gap-1.5 text-[22px] font-extrabold tracking-tight text-ink">
                  <input
                    type="number"
                    min={minQty}
                    value={qty || ""}
                    onChange={(e) => setQty(Number(e.target.value))}
                    disabled={loading}
                    aria-label="Jumlah"
                    className="tnum w-28 border-b-2 border-line bg-transparent pb-0.5 outline-none transition-colors focus:border-brand"
                  />
                  <span className="text-[14px] font-bold text-muted">{satuan}</span>
                </label>

                <div className="flex items-center gap-2">
                  <QtyBtn
                    onClick={() => setQty((v) => Math.max(minQty, (Number(v) || 0) - step))}
                    label="Kurangi"
                    disabled={qty <= minQty || loading}
                  >
                    <span className="block h-[2px] w-3.5 rounded bg-ink" />
                  </QtyBtn>
                  <QtyBtn
                    onClick={() => setQty((v) => (Number(v) || 0) + step)}
                    label="Tambah"
                    disabled={loading}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <path d="M12 5v14M5 12h14" strokeLinecap="round" />
                    </svg>
                  </QtyBtn>
                </div>
              </div>

              {/* Quick increment pills */}
              <div className="mt-3 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => setQty(minQty)}
                  className="tnum rounded-full bg-chip px-2.5 py-1 text-[10.5px] font-bold text-body transition-colors hover:bg-soft hover:text-brand-dark"
                >
                  MOQ ({angka(minQty)})
                </button>
                {quickAdds.map((inc) => (
                  <button
                    key={inc}
                    type="button"
                    disabled={loading}
                    onClick={() => setQty((v) => (Number(v) || 0) + inc)}
                    className="tnum rounded-full bg-chip px-2.5 py-1 text-[10.5px] font-bold text-body transition-colors hover:bg-soft hover:text-brand-dark"
                  >
                    +{angka(inc)} {satuan}
                  </button>
                ))}
              </div>
            </div>

            {/* Kota & Batas kirim */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-[18px] border border-line bg-white px-4 py-3.5 shadow-[0_2px_8px_rgba(11,18,32,0.025)]">
                <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-muted">Kota kirim</p>
                <input
                  value={kota}
                  onChange={(e) => setKota(e.target.value)}
                  disabled={loading}
                  placeholder="Nama kota"
                  aria-label="Kota kirim"
                  className="mt-1.5 w-full border-b-2 border-line bg-transparent pb-0.5 text-[14px] font-extrabold text-ink outline-none transition-colors focus:border-brand"
                />
                <p className="mt-1.5 text-[10px] font-medium text-muted">Ketik atau pilih kota</p>
              </div>

              <label className="block rounded-[18px] border border-line bg-white px-4 py-3.5 shadow-[0_2px_8px_rgba(11,18,32,0.025)]">
                <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-muted">Batas kirim</p>
                <div className="relative mt-1.5">
                  <p className="text-[14px] font-extrabold text-ink">{deadlineLabel}</p>
                  <input
                    type="date"
                    min={minDeadline}
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    disabled={loading}
                    aria-label="Batas kirim"
                    className="mt-1 w-full cursor-pointer text-[10.5px] font-semibold text-muted outline-none"
                  />
                </div>
                {deadlineYear ? <span className="sr-only">{deadlineYear}</span> : null}
              </label>
            </div>

            {/* Quick city chips */}
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {QUICK_CITIES.map((c) => {
                const on = kota.trim().toLowerCase() === c.toLowerCase();
                return (
                  <button
                    key={c}
                    type="button"
                    disabled={loading}
                    onClick={() => setKota(c)}
                    className={`shrink-0 rounded-full px-3 py-1 text-[10.5px] font-bold transition-all ${
                      on ? "bg-ink text-white" : "bg-chip text-body hover:bg-slate-200/70"
                    }`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>

            {/* Termin diminta */}
            <div className="pt-1">
              <div className="flex items-end justify-between">
                <p className="text-[13px] font-extrabold text-ink">Termin diminta</p>
                <p className="text-[11px] font-medium text-muted">{rfqDraft.termHint}</p>
              </div>
              <div className="mt-2.5 grid grid-cols-4 gap-2">
                {rfqDraft.terms.map((t) => {
                  const on = t === term;
                  return (
                    <button
                      key={t}
                      type="button"
                      disabled={loading}
                      onClick={() => setTerm(t)}
                      className={`rounded-[13px] py-2.5 text-[11.5px] font-bold transition-all ${
                        on
                          ? "bg-soft text-brand-dark ring-1.5 ring-brand"
                          : "bg-chip text-body hover:bg-slate-200/70"
                      }`}
                    >
                      {t}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Broadcast Sealed Info */}
            <div className="flex items-start gap-3 rounded-[18px] bg-blue-soft/90 px-4 py-3.5 ring-1 ring-blue/10">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-white text-blue shadow-xs">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 3 20 6v5c0 5-3.5 7.5-8 9-4.5-1.5-8-4-8-9V6l8-3Z" strokeLinejoin="round" />
                  <path d="m9 12 2 2 4-5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <div>
                <p className="text-[12px] font-extrabold text-blue-dark">
                  {!suppliersReady
                    ? "Memuat supplier terverifikasi…"
                    : `Dibroadcast ke ${suppliers.length} supplier terverifikasi`}
                </p>
                <p className="mt-0.5 text-[11px] font-medium leading-relaxed text-blue-dark/75">
                  Penawaran bersifat tertutup (sealed) — supplier tidak saling melihat harga pesaing.
                </p>
              </div>
            </div>

            {/* Estimasi Total */}
            <div className="rounded-[18px] border border-line bg-mist/70 px-4 py-3.5">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold text-muted">Estimasi subtotal barang</p>
                  <p className="tnum mt-0.5 text-[23px] font-extrabold tracking-tight text-ink">{rupiah(estTotal)}</p>
                </div>
                <Chip tone="gray">Belum termasuk ongkir</Chip>
              </div>
            </div>

            {error ? (
              <div className="rounded-[14px] bg-red-soft px-3.5 py-2.5 text-[11.5px] font-semibold text-red">
                {error}
              </div>
            ) : null}
          </div>
        )}
      </div>

      <BottomCta
        onClick={handleKirim}
        disabled={loading || !formReady}
        loading={loading}
        sub="Penawaran masuk bisa langsung dibandingkan per TCO"
      >
        {ctaLabel}
      </BottomCta>

      {/* Product switcher bottom sheet */}
      <BottomSheet
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Pilih Produk Katalog"
        subtitle="Semua produk dari supplier terverifikasi"
      >
        {loadingKatalog ? (
          <div className="space-y-2.5">
            <Skeleton className="h-[68px] w-full rounded-[16px]" />
            <Skeleton className="h-[68px] w-full rounded-[16px]" />
          </div>
        ) : katalogList.length === 0 ? (
          <p className="py-6 text-center text-[12px] font-medium text-muted">Belum ada produk lain di katalog.</p>
        ) : (
          <div className="space-y-2">
            {katalogList.map((item) => {
              const active = item.id === produkId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setPickerOpen(false);
                    if (!active) nav(`/rfq/new?produk=${item.id}`, { replace: true });
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-[16px] border px-3.5 py-3 text-left transition-all ${
                    active ? "border-brand bg-soft/60" : "border-line bg-white hover:bg-mist"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-bold text-ink">{item.nama}</p>
                    <p className="mt-0.5 truncate text-[11px] font-medium text-muted">
                      {item.suppliers?.nama} · {terminLabel(item.termin_hari)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="tnum text-[13px] font-extrabold text-ink">{rupiah(item.harga)}</p>
                    <p className="text-[10px] font-medium text-muted">/ {item.satuan || "kg"}</p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </BottomSheet>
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
    if (!Object.hasOwn(TERM_DAYS, term)) {
      setError("Silakan pilih termin pembayaran yang tersedia.");
      return;
    }

    setLoading(true);
    let rfqId = null;

    try {
      const deadlineValue = deadline || isoOffsetDays(7);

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

      const invites = suppliers.map((s) => ({
        rfq_id: rfq.id,
        supplier_id: s.id,
      }));

      const { error: inviteError } = await supabase.from("rfq_invites").insert(invites);
      if (inviteError) throw inviteError;

      showToast(`RFQ dibroadcast ke ${suppliers.length} supplier terverifikasi!`);
      nav(`/rfq/${rfq.id}/quotes`);
    } catch (e) {
      if (rfqId) {
        const { error: cleanupError } = await supabase.from("rfqs").delete().eq("id", rfqId);
        if (cleanupError) {
          setError(`Undangan supplier gagal dan RFQ belum berhasil dibersihkan. ${cleanupError.message}`);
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

function Step({ n, label, state }) {
  const done = state === "done";
  const active = state === "active";
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors ${
        done || active ? "bg-soft text-brand-dark" : "bg-chip text-muted"
      }`}
    >
      <span
        className={`inline-flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-extrabold ${
          done || active ? "bg-brand text-white" : "bg-slate-300 text-white"
        }`}
      >
        {done ? (
          <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2">
            <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : (
          n
        )}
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
      className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-chip text-ink transition-all hover:bg-slate-200 active:scale-95 disabled:opacity-35"
    >
      {children}
    </button>
  );
}
