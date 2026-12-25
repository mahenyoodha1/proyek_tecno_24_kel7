import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AppShell, ScreenHeader, BottomCta, Chip, Skeleton } from "../../components/Shell";
import { Field, FieldArea, FieldSelect } from "../../components/Field";
import { getSupplierId, getProduk, saveProduk, rupiah, angka, terminLabel } from "../../lib/api";
import { validateProduk, normSatuan } from "../../lib/validate";
import { useToast } from "../../lib/toast";

const blank = {
  nama: "",
  grade: "",
  satuan: "kg",
  harga: "",
  moq: "",
  lead_hari: "3",
  termin_hari: "30",
  stok: "",
  kemasan: "",
  lokasi: "",
  catatan: "",
};

const TERMIN_PRESETS = [
  { val: "0", label: "Tunai" },
  { val: "14", label: "14 hr" },
  { val: "30", label: "30 hr" },
  { val: "45", label: "45 hr" },
];

export default function ProdukForm() {
  const nav = useNavigate();
  const { id } = useParams();
  const { showToast } = useToast();
  const sid = getSupplierId();

  const [form, setForm] = useState(blank);
  const [loading, setLoading] = useState(Boolean(id && sid));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }));
  };

  useEffect(() => {
    if (!sid) {
      nav("/supplier", { replace: true });
      return;
    }
    if (!id) return;

    let alive = true;
    (async () => {
      const { data, error: e } = await getProduk(id);
      if (!alive) return;
      if (e || !data) {
        setError(e?.message || "Produk tidak ditemukan.");
        setLoading(false);
        return;
      }
      if (data.supplier_id !== sid) {
        setError("Produk ini milik supplier lain.");
        setLoading(false);
        return;
      }
      setForm({
        nama: data.nama || "",
        grade: data.grade || "",
        satuan: normSatuan(data.satuan || "kg"),
        harga: String(data.harga ?? ""),
        moq: String(data.moq ?? ""),
        lead_hari: String(data.lead_hari ?? ""),
        termin_hari: String(data.termin_hari ?? ""),
        stok: String(data.stok ?? ""),
        kemasan: data.kemasan || "",
        lokasi: data.lokasi || "",
        catatan: data.catatan || "",
      });
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [id, sid, nav]);

  async function simpan() {
    setError("");
    const errs = validateProduk(form);
    setErrors(errs);
    if (Object.keys(errs).length) {
      setError("Periksa kembali isian yang ditandai merah.");
      return;
    }
    setSaving(true);
    try {
      const { error: e } = await saveProduk({ ...form, supplier_id: sid }, id);
      if (e) throw e;
      showToast(id ? "Perubahan produk disimpan!" : "Produk berhasil ditambahkan ke katalog!");
      nav("/supplier");
    } catch (e) {
      setError(e.message || "Gagal menyimpan produk.");
    } finally {
      setSaving(false);
    }
  }

  const previewPrice = Number(form.harga) > 0 ? rupiah(form.harga) : "Rp0";
  const previewSatuan = normSatuan(form.satuan) || "kg";

  return (
    <AppShell active="akun" onNavigate={(p) => nav(p)} hasCta>
      <ScreenHeader
        title={id ? "Edit Produk" : "Produk Baru"}
        subtitle="Harga akun privat untuk buyer terverifikasi"
        back
        onBack={() => nav("/supplier")}
      />

      <div className="px-5">
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-[88px] w-full rounded-[18px]" />
            <Skeleton className="h-[60px] w-full rounded-[14px]" />
            <Skeleton className="h-[60px] w-full rounded-[14px]" />
          </div>
        ) : (
          <>
            {/* Live Preview Card */}
            <div className="rounded-[18px] border border-brand/20 bg-mint p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-brand-dark">
                    Pratinjau Katalog
                  </span>
                  <p className="mt-1 truncate text-[14px] font-extrabold text-ink">
                    {form.nama.trim() || "Nama produk Anda"}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] font-medium text-muted">
                    {[form.grade.trim(), form.kemasan.trim(), form.lokasi.trim()].filter(Boolean).join(" · ") ||
                      "Grade · Kemasan · Lokasi"}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="tnum text-[15px] font-extrabold text-brand-dark">{previewPrice}</p>
                  <p className="text-[10px] font-semibold text-muted">/ {previewSatuan}</p>
                </div>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <Chip tone="green">{terminLabel(form.termin_hari === "" ? 30 : form.termin_hari)}</Chip>
                <Chip tone="blue">Lead {form.lead_hari === "" ? 3 : form.lead_hari} hr</Chip>
                <Chip tone="white">
                  MOQ {angka(form.moq === "" ? 100 : form.moq)} {previewSatuan}
                </Chip>
              </div>
            </div>

            {/* Form fields */}
            <div className="mt-4 space-y-3.5 rounded-[20px] border border-line bg-white p-4 shadow-[0_2px_8px_rgba(11,18,32,0.025)]">
              <Field
                label="Nama produk"
                placeholder="Gula Pasir Premium"
                value={form.nama}
                onChange={set("nama")}
                error={errors.nama}
              />

              <div className="grid grid-cols-2 gap-2.5">
                <Field label="Grade" placeholder="Grade A" value={form.grade} onChange={set("grade")} />
                <FieldSelect label="Satuan" value={form.satuan} onChange={set("satuan")} error={errors.satuan}>
                  <option value="kg">kg (kilogram)</option>
                  <option value="kL">kL (kiloliter)</option>
                </FieldSelect>
              </div>

              <Field
                label={`Harga akun (Rp / ${previewSatuan})`}
                prefix="Rp"
                placeholder="14200"
                value={form.harga}
                onChange={set("harga")}
                error={errors.harga}
                inputMode="numeric"
                hint="Tulis angka tanpa titik ribuan · privat untuk buyer"
              />

              <div className="grid grid-cols-2 gap-2.5">
                <Field
                  label="MOQ"
                  placeholder="100"
                  suffix={previewSatuan}
                  value={form.moq}
                  onChange={set("moq")}
                  inputMode="numeric"
                  error={errors.moq}
                />
                <Field
                  label="Stok siap"
                  placeholder="3500"
                  suffix={previewSatuan}
                  value={form.stok}
                  onChange={set("stok")}
                  inputMode="numeric"
                  error={errors.stok}
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <Field
                  label="Lead kirim"
                  placeholder="3"
                  suffix="hari"
                  value={form.lead_hari}
                  onChange={set("lead_hari")}
                  error={errors.lead_hari}
                  inputMode="numeric"
                />
                <Field
                  label="Termin"
                  placeholder="30"
                  suffix="hari"
                  value={form.termin_hari}
                  onChange={set("termin_hari")}
                  error={errors.termin_hari}
                  inputMode="numeric"
                  hint="0 = tunai"
                />
              </div>

              {/* Quick termin preset pills */}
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

              <Field label="Kemasan" placeholder="Karung 25 kg" value={form.kemasan} onChange={set("kemasan")} />
              <Field label="Lokasi gudang" placeholder="Gudang Semarang" value={form.lokasi} onChange={set("lokasi")} />
              <FieldArea
                label="Catatan"
                placeholder="Ongkir dari Rp250.000, bisa nego termin"
                rows={3}
                value={form.catatan}
                onChange={set("catatan")}
              />
            </div>
          </>
        )}

        {error ? (
          <p className="mt-3 rounded-[14px] bg-red-soft px-3.5 py-2.5 text-[11.5px] font-semibold text-red">{error}</p>
        ) : null}
      </div>

      <BottomCta
        onClick={simpan}
        disabled={saving || loading}
        loading={saving}
        sub="Langsung tampil di katalog akun buyer begitu disimpan"
      >
        {saving ? "Menyimpan…" : id ? "Simpan Perubahan" : "Simpan & Tayangkan Produk"}
      </BottomCta>
    </AppShell>
  );
}
