import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AppShell, ScreenHeader, BottomCta, Chip, Skeleton, EmptyState } from "../../components/Shell";
import { Field, FieldArea } from "../../components/Field";
import { getSupplierId, getRfqUntukSupplier, saveQuote, rupiah, angka, terminLabel } from "../../lib/api";
import { validateQuote, hitungTotal, rfqLewatBatas } from "../../lib/validate";
import { useToast } from "../../lib/toast";

const KOSONG = { harga_per_kg: "", termin_hari: "30", lead_hari: "3", moq_kg: "", ongkir: "0", catatan: "" };

const TERMIN_PRESETS = [
  { val: "0", label: "Tunai" },
  { val: "14", label: "14 hr" },
  { val: "30", label: "30 hr" },
  { val: "45", label: "45 hr" },
];

const dariQuote = (q) => ({
  harga_per_kg: String(q.harga_per_kg ?? ""),
  termin_hari: String(q.termin_hari ?? ""),
  lead_hari: String(q.lead_hari ?? ""),
  moq_kg: String(q.moq_kg ?? ""),
  ongkir: String(q.ongkir ?? 0),
  catatan: q.catatan || "",
});

const dariProduk = (p) => ({
  harga_per_kg: String(p.harga ?? ""),
  termin_hari: String(p.termin_hari ?? 30),
  lead_hari: String(p.lead_hari ?? 3),
  moq_kg: String(p.moq ?? ""),
  ongkir: "0",
  catatan: "",
});

export default function KirimPenawaran() {
  const nav = useNavigate();
  const { rfqId } = useParams();
  const { showToast } = useToast();
  const sid = getSupplierId();

  const [state, setState] = useState({ loading: Boolean(sid), diundang: true, rfq: null, quote: null, prefill: false });
  const [form, setForm] = useState(KOSONG);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!sid) return;
    let alive = true;
    (async () => {
      const { data, error: e } = await getRfqUntukSupplier(rfqId, sid);
      if (!alive) return;
      if (e) {
        setError(e.message || "Gagal memuat RFQ.");
        setState((s) => ({ ...s, loading: false }));
        return;
      }
      if (!data || data.diundang === false) {
        setState({ loading: false, diundang: false, rfq: null, quote: null, prefill: false });
        return;
      }
      if (data.quote) setForm(dariQuote(data.quote));
      else if (data.produk) setForm(dariProduk(data.produk));
      setState({
        loading: false,
        diundang: true,
        rfq: data.rfq,
        quote: data.quote,
        prefill: !data.quote && Boolean(data.produk),
      });
    })();
    return () => {
      alive = false;
    };
  }, [rfqId, sid]);

  const { rfq, quote } = state;
  const satuan = rfq?.satuan || "kg";
  const tutup = rfq ? rfq.status === "selesai" || rfqLewatBatas(rfq.deadline) : false;
  const terkunci = quote ? quote.status !== "masuk" || tutup : tutup;
  const total = useMemo(() => (rfq ? hitungTotal(form, rfq.qty_kg) : 0), [form, rfq]);
  const ongkir = Number(form.ongkir) > 0 ? Number(form.ongkir) : 0;
  const subtotal = total > 0 ? total - ongkir : 0;

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }));
  };

  async function kirim() {
    setError("");
    const errs = validateQuote(form, rfq);
    setErrors(errs);
    if (Object.keys(errs).length) {
      setError("Periksa kembali isian yang ditandai merah.");
      return;
    }
    setSaving(true);
    try {
      const { error: e } = await saveQuote({ rfq, supplierId: sid, form, existingId: quote?.id });
      if (e) throw e;
      const msg = quote ? "Penawaran berhasil diperbarui!" : "Penawaran terkirim ke buyer!";
      showToast(msg);
      nav("/supplier/rfq", { replace: true, state: { notice: msg } });
    } catch (e) {
      setError(e.message || "Gagal mengirim penawaran.");
    } finally {
      setSaving(false);
    }
  }

  let pesanKunci = "";
  if (terkunci) {
    if (quote?.status === "dipilih") pesanKunci = "Penawaran Anda dipilih buyer, jadi tidak bisa diubah lagi.";
    else if (quote?.status === "ditolak") pesanKunci = "Buyer memilih penawaran lain, jadi penawaran ini tidak bisa diubah.";
    else if (quote) pesanKunci = "Batas penawaran sudah lewat, jadi penawaran tidak bisa diubah.";
    else pesanKunci = "Batas penawaran sudah lewat atau RFQ sudah selesai, jadi penawaran baru tidak bisa dikirim.";
  }

  return (
    <AppShell active="akun" onNavigate={(p) => nav(p)} hasCta={Boolean(rfq && !terkunci)}>
      <ScreenHeader
        title={quote ? "Penawaran Anda" : "Beri Penawaran"}
        subtitle="Penawaran tertutup (sealed bid)"
        back
        onBack={() => nav("/supplier/rfq")}
      />

      <div className="px-5">
        {!sid ? (
          <EmptyState
            title="Anda belum masuk"
            description="Masuk dengan NIB perusahaan Anda untuk mengirim penawaran."
            actionLabel="Masuk dengan NIB"
            onAction={() => nav("/supplier/masuk")}
          />
        ) : null}

        {sid && state.loading ? (
          <div className="space-y-3">
            <Skeleton className="h-[126px] w-full rounded-[18px]" />
            <Skeleton className="h-[64px] w-full rounded-[14px]" />
            <Skeleton className="h-[110px] w-full rounded-[18px]" />
          </div>
        ) : null}

        {sid && !state.loading && !state.diundang ? (
          <EmptyState
            title="RFQ tidak ditemukan untuk akun ini"
            description="Permintaan penawaran ini tidak dikirimkan ke perusahaan Anda."
            actionLabel="Kembali ke Permintaan Masuk"
            onAction={() => nav("/supplier/rfq")}
          />
        ) : null}

        {error && !rfq ? (
          <p className="rounded-[14px] bg-amber-soft px-3.5 py-2.5 text-[11.5px] font-semibold text-amber">{error}</p>
        ) : null}

        {rfq ? (
          <>
            {/* RFQ Brief Card */}
            <div className="rounded-[20px] border border-line bg-white p-4 shadow-[0_2px_8px_rgba(11,18,32,0.03)]">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-[14.5px] font-extrabold text-ink">{rfq.produk}</p>
                  <p className="mt-0.5 truncate text-[11px] font-medium text-muted">
                    {rfq.buyer_name} · Tujuan {rfq.kota_kirim}
                  </p>
                </div>
                <Chip tone={tutup ? "amber" : "green"} dot>
                  {tutup ? "Ditutup" : "Terbuka"}
                </Chip>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <div className="rounded-[12px] bg-mist px-2.5 py-2">
                  <p className="text-[9.5px] font-semibold text-muted">Jumlah</p>
                  <p className="tnum mt-0.5 text-[12px] font-extrabold text-ink">
                    {angka(rfq.qty_kg)} {satuan}
                  </p>
                </div>
                <div className="rounded-[12px] bg-mist px-2.5 py-2">
                  <p className="text-[9.5px] font-semibold text-muted">Batas</p>
                  <p className="tnum mt-0.5 text-[12px] font-extrabold text-ink">
                    {rfq.deadline
                      ? new Date(rfq.deadline).toLocaleDateString("id-ID", { day: "numeric", month: "short" })
                      : "-"}
                  </p>
                </div>
                <div className="rounded-[12px] bg-mist px-2.5 py-2">
                  <p className="text-[9.5px] font-semibold text-muted">Termin</p>
                  <p className="mt-0.5 truncate text-[12px] font-extrabold text-ink">
                    {rfq.termin_hari === null || rfq.termin_hari === undefined ? "—" : terminLabel(rfq.termin_hari)}
                  </p>
                </div>
              </div>
            </div>

            {terkunci ? (
              <div className="mt-3 rounded-[14px] bg-amber-soft px-3.5 py-2.5 text-[11px] font-semibold text-amber">
                {pesanKunci}
              </div>
            ) : null}

            {state.prefill && !terkunci ? (
              <div className="mt-3 rounded-[14px] bg-blue-soft px-3.5 py-2.5 text-[11px] font-semibold text-blue-dark">
                Isian awal diisi otomatis dari produk katalog Anda. Silakan sesuaikan bila perlu.
              </div>
            ) : null}

            {/* Quote Form */}
            <fieldset
              disabled={terkunci || saving}
              className="mt-4 space-y-3.5 rounded-[20px] border border-line bg-white p-4 shadow-[0_2px_8px_rgba(11,18,32,0.025)]"
            >
              <Field
                label={`Harga per ${satuan}`}
                prefix="Rp"
                placeholder="14000"
                value={form.harga_per_kg}
                onChange={set("harga_per_kg")}
                inputMode="numeric"
                hint={
                  Number(form.harga_per_kg) > 0
                    ? `Terbaca: ${rupiah(form.harga_per_kg)} / ${satuan}`
                    : "Tulis angka tanpa titik ribuan"
                }
                error={errors.harga_per_kg}
              />

              <div className="grid grid-cols-2 gap-2.5">
                <Field
                  label="Termin"
                  suffix="hari"
                  placeholder="30"
                  value={form.termin_hari}
                  onChange={set("termin_hari")}
                  inputMode="numeric"
                  hint="0 = tunai"
                  error={errors.termin_hari}
                />
                <Field
                  label="Lead time"
                  suffix="hari"
                  placeholder="3"
                  value={form.lead_hari}
                  onChange={set("lead_hari")}
                  inputMode="numeric"
                  error={errors.lead_hari}
                />
              </div>

              {!terkunci ? (
                <div className="flex flex-wrap gap-1.5">
                  {TERMIN_PRESETS.map((p) => {
                    const on = String(form.termin_hari) === p.val;
                    return (
                      <button
                        key={p.val}
                        type="button"
                        onClick={() => {
                          setForm((f) => ({ ...f, termin_hari: p.val }));
                          if (errors.termin_hari) setErrors((x) => ({ ...x, termin_hari: undefined }));
                        }}
                        className={`rounded-full px-3 py-1 text-[10.5px] font-bold transition-all ${
                          on ? "bg-soft text-brand-dark ring-1 ring-brand/40" : "bg-chip text-body hover:bg-slate-200/70"
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              ) : null}

              <div className="grid grid-cols-2 gap-2.5">
                <Field
                  label={`MOQ (${satuan})`}
                  suffix={satuan}
                  placeholder="100"
                  value={form.moq_kg}
                  onChange={set("moq_kg")}
                  inputMode="numeric"
                  error={errors.moq_kg}
                />
                <Field
                  label="Ongkir"
                  prefix="Rp"
                  placeholder="0"
                  value={form.ongkir}
                  onChange={set("ongkir")}
                  inputMode="numeric"
                  hint="Kosong dianggap 0"
                  error={errors.ongkir}
                />
              </div>

              <FieldArea
                label="Catatan (opsional)"
                rows={3}
                maxLength={300}
                placeholder="Mis. harga berlaku 7 hari, kemasan karung 50 kg"
                value={form.catatan}
                onChange={set("catatan")}
                error={errors.catatan}
              />
            </fieldset>

            {/* TCO Summary Card */}
            <div className="mt-4 rounded-[20px] border border-brand/20 bg-soft/85 p-4">
              <div className="flex items-center justify-between text-[11.5px] font-medium text-body">
                <span>
                  Subtotal ({angka(rfq.qty_kg)} {satuan})
                </span>
                <span className="tnum font-bold text-ink">{rupiah(subtotal)}</span>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[11.5px] font-medium text-body">
                <span>Ongkir pengiriman</span>
                <span className="tnum font-bold text-ink">{rupiah(ongkir)}</span>
              </div>
              <div className="mt-3 flex items-baseline justify-between border-t border-brand/15 pt-2.5">
                <span className="text-[12.5px] font-extrabold text-deep">Total TCO Penawaran</span>
                <span className="tnum text-[18px] font-extrabold tracking-tight text-brand-dark">{rupiah(total)}</span>
              </div>
            </div>

            <p className="mt-2.5 text-center text-[10.5px] font-medium leading-relaxed text-muted">
              Penawaran Anda bersifat rahasia — tidak terlihat oleh supplier lain dan hanya dibandingkan oleh buyer pemilik RFQ.
            </p>

            {error ? (
              <p className="mt-3 rounded-[14px] bg-red-soft px-3.5 py-2.5 text-[11.5px] font-semibold text-red">{error}</p>
            ) : null}
          </>
        ) : null}
      </div>

      {rfq && !terkunci ? (
        <BottomCta
          onClick={kirim}
          disabled={saving}
          loading={saving}
          hint={total > 0 ? `Total penawaran ${rupiah(total)}` : undefined}
          sub={quote ? "Mengganti penawaran Anda sebelumnya" : "Langsung masuk ke perbandingan TCO buyer"}
        >
          {saving ? "Menyimpan…" : quote ? "Perbarui Penawaran" : "Kirim Penawaran"}
        </BottomCta>
      ) : null}
    </AppShell>
  );
}
