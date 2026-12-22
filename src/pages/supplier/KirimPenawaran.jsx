import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AppShell, ScreenHeader, BottomCta, Chip } from "../../components/Shell";
import { Field, FieldArea } from "../../components/Field";
import { getSupplierId, getRfqUntukSupplier, saveQuote, rupiah, angka, terminLabel } from "../../lib/api";
import { validateQuote, hitungTotal, rfqLewatBatas } from "../../lib/validate";

const KOSONG = { harga_per_kg: "", termin_hari: "30", lead_hari: "3", moq_kg: "", ongkir: "0", catatan: "" };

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
      setState({ loading: false, diundang: true, rfq: data.rfq, quote: data.quote, prefill: !data.quote && Boolean(data.produk) });
    })();
    return () => {
      alive = false;
    };
  }, [rfqId, sid]);

  const { rfq, quote } = state;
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
      nav("/supplier/rfq", {
        replace: true,
        state: { notice: quote ? "Penawaran diperbarui." : "Penawaran terkirim ke buyer." },
      });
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
    <AppShell active="home" onNavigate={(p) => nav(p)}>
      <ScreenHeader
        title={quote ? "Penawaran Anda" : "Beri Penawaran"}
        back
        onBack={() => nav("/supplier/rfq")}
      />

      <div className="px-6">
        {!sid ? (
          <div className="rounded-[18px] border border-dashed border-[#D5DDE7] bg-[#F9FBFD] px-5 py-8 text-center">
            <p className="text-[13px] font-bold text-ink">Anda belum masuk</p>
            <button
              onClick={() => nav("/supplier/masuk")}
              className="mt-4 rounded-full bg-brand px-5 py-[10px] text-[12px] font-bold text-white"
            >
              Masuk dengan NIB
            </button>
          </div>
        ) : null}

        {sid && state.loading ? (
          <p className="rounded-[16px] bg-mist p-5 text-center text-[12px] text-muted">Memuat RFQ...</p>
        ) : null}

        {sid && !state.loading && !state.diundang ? (
          <div className="rounded-[18px] border border-dashed border-[#D5DDE7] bg-[#F9FBFD] px-5 py-8 text-center">
            <p className="text-[13px] font-bold text-ink">RFQ tidak ditemukan untuk akun ini</p>
            <p className="mt-2 text-[11px] text-muted">RFQ ini tidak dikirim ke perusahaan Anda.</p>
          </div>
        ) : null}

        {error && !rfq ? (
          <p className="rounded-[14px] bg-amber-soft p-3 text-[11px] font-semibold text-amber">{error}</p>
        ) : null}

        {rfq ? (
          <>
            <div className="rounded-[18px] border border-[#E6ECF2] bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-extrabold text-ink">{rfq.produk}</p>
                  <p className="mt-1 text-[11px] font-medium text-muted">
                    {rfq.buyer_name} · Tujuan: {rfq.kota_kirim}
                  </p>
                </div>
                <Chip tone={tutup ? "amber" : "green"}>{tutup ? "Ditutup" : "Terbuka"}</Chip>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <div className="rounded-[12px] bg-mist p-2.5">
                  <p className="text-[10px] text-muted">Jumlah</p>
                  <p className="mt-1 text-[12px] font-bold text-ink">{angka(rfq.qty_kg)} {rfq.satuan}</p>
                </div>
                <div className="rounded-[12px] bg-mist p-2.5">
                  <p className="text-[10px] text-muted">Batas</p>
                  <p className="mt-1 text-[12px] font-bold text-ink">
                    {rfq.deadline ? new Date(rfq.deadline).toLocaleDateString("id-ID") : "-"}
                  </p>
                </div>
                <div className="rounded-[12px] bg-mist p-2.5">
                  <p className="text-[10px] text-muted">Termin diminta</p>
                  <p className="mt-1 text-[12px] font-bold text-ink">
                    {rfq.termin_hari === null || rfq.termin_hari === undefined ? "-" : terminLabel(rfq.termin_hari)}
                  </p>
                </div>
              </div>
            </div>

            {terkunci ? (
              <p className="mt-3 rounded-[14px] bg-amber-soft px-3.5 py-2.5 text-[11px] font-semibold text-amber">{pesanKunci}</p>
            ) : null}
            {state.prefill && !terkunci ? (
              <p className="mt-3 rounded-[14px] bg-blue-soft px-3.5 py-2.5 text-[10.5px] font-semibold text-blue-dark">
                Isian awal diambil dari produk Anda dengan nama yang sama. Silakan sesuaikan.
              </p>
            ) : null}

            <fieldset disabled={terkunci || saving} className="mt-4 space-y-3 border-0 p-0">
              <Field
                label={`Harga per ${rfq.satuan} (Rp)`}
                placeholder="14000"
                value={form.harga_per_kg}
                onChange={set("harga_per_kg")}
                inputMode="numeric"
                hint="Tulis angka tanpa titik ribuan"
                error={errors.harga_per_kg}
              />
              <div className="grid grid-cols-2 gap-3">
                <Field
                  label="Termin (hari)"
                  placeholder="30"
                  value={form.termin_hari}
                  onChange={set("termin_hari")}
                  inputMode="numeric"
                  hint="0 = tunai"
                  error={errors.termin_hari}
                />
                <Field
                  label="Lead time (hari)"
                  placeholder="3"
                  value={form.lead_hari}
                  onChange={set("lead_hari")}
                  inputMode="numeric"
                  error={errors.lead_hari}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field
                  label={`MOQ (${rfq.satuan})`}
                  placeholder="100"
                  value={form.moq_kg}
                  onChange={set("moq_kg")}
                  inputMode="numeric"
                  error={errors.moq_kg}
                />
                <Field
                  label="Ongkir (Rp)"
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

            <div className="mt-4 rounded-[18px] bg-soft p-4">
              <div className="flex items-center justify-between text-[11.5px] font-medium text-body">
                <span>Subtotal (harga × {angka(rfq.qty_kg)} {rfq.satuan})</span>
                <span className="font-bold text-ink">{rupiah(subtotal)}</span>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[11.5px] font-medium text-body">
                <span>Ongkir</span>
                <span className="font-bold text-ink">{rupiah(ongkir)}</span>
              </div>
              <div className="mt-2 flex items-center justify-between border-t border-brand/15 pt-2">
                <span className="text-[12px] font-bold text-ink">Total penawaran</span>
                <span className="text-[15px] font-extrabold text-brand-dark">{rupiah(total)}</span>
              </div>
            </div>
            <p className="mt-2 text-[10.5px] font-medium leading-relaxed text-muted">
              Penawaran Anda tidak ditampilkan ke supplier lain di aplikasi dan hanya dibandingkan oleh buyer pemilik RFQ.
            </p>

            {error ? <p className="mt-3 text-[11px] font-semibold text-red-600">{error}</p> : null}
            <div className="h-2" />
          </>
        ) : null}
      </div>

      {rfq && !terkunci ? (
        <BottomCta onClick={kirim} disabled={saving} sub={quote ? "Mengganti penawaran sebelumnya" : "Langsung masuk ke daftar bandingan buyer"}>
          {saving ? "Menyimpan..." : quote ? "Perbarui Penawaran" : "Kirim Penawaran"}
        </BottomCta>
      ) : null}
    </AppShell>
  );
}
