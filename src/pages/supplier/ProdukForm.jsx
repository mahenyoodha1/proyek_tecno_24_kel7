import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AppShell, ScreenHeader, BottomCta } from "../../components/Shell";
import { Field, FieldArea } from "../../components/Field";
import { getSupplierId, getProduk, saveProduk } from "../../lib/api";
import { validateProduk, normSatuan } from "../../lib/validate";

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

export default function ProdukForm() {
  const nav = useNavigate();
  const { id } = useParams();
  const sid = getSupplierId();
  const [form, setForm] = useState(blank);
  const [loading, setLoading] = useState(Boolean(id));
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
    if (!id) {
      setLoading(false);
      return;
    }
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
      nav("/supplier");
    } catch (e) {
      setError(e.message || "Gagal menyimpan produk.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell active="home" onNavigate={(p) => nav(p)}>
      <ScreenHeader title={id ? "Edit Produk" : "Produk Baru"} back onBack={() => nav("/supplier")} />

      <div className="px-6">
        {loading ? (
          <p className="rounded-[16px] border border-dashed border-[#D5DDE7] bg-[#F9FBFD] px-4 py-6 text-center text-[11.5px] font-medium text-muted">
            Memuat produk…
          </p>
        ) : (
          <div className="space-y-3">
            <Field label="Nama produk" placeholder="Gula Pasir Premium" value={form.nama} onChange={set("nama")} error={errors.nama} />
            <div className="grid grid-cols-2 gap-2.5">
              <Field label="Grade" placeholder="Grade A" value={form.grade} onChange={set("grade")} />
              <label className="block">
                <span className="text-[11px] font-bold text-ink">Satuan</span>
                <select value={form.satuan} onChange={set("satuan")} className="mt-1.5 w-full rounded-[14px] border border-[#E6ECF2] bg-white px-3 py-3 text-[13px] text-ink">
                  <option value="kg">kg</option>
                  <option value="kL">kL (kiloliter)</option>
                </select>
                {errors.satuan ? <span className="text-[10.5px] font-semibold text-red-600">{errors.satuan}</span> : null}
              </label>
            </div>
            <Field
              label="Harga akun (Rp / satuan)"
              placeholder="14200"
              value={form.harga}
              onChange={set("harga")}
              error={errors.harga}
              inputMode="numeric"
              hint="Harga privat untuk buyer, tidak tampil publik"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <Field label="MOQ" placeholder="100" value={form.moq} onChange={set("moq")} inputMode="numeric" error={errors.moq} />
              <Field label="Stok siap" placeholder="3500" value={form.stok} onChange={set("stok")} inputMode="numeric" error={errors.stok} />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <Field
                label="Lead kirim (hari)"
                placeholder="3"
                value={form.lead_hari}
                onChange={set("lead_hari")}
                error={errors.lead_hari}
                inputMode="numeric"
              />
              <Field
                label="Termin (hari)"
                placeholder="30"
                value={form.termin_hari}
                onChange={set("termin_hari")}
                error={errors.termin_hari}
                inputMode="numeric"
                hint="0 = tunai"
              />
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
        )}

        {error ? <p className="mt-3 text-[11px] font-semibold text-red-600">{error}</p> : null}
        <div className="h-2" />
      </div>

      <BottomCta onClick={simpan} disabled={saving || loading} sub="Tampil di katalog buyer begitu disimpan">
        {saving ? "Menyimpan..." : id ? "Simpan Perubahan" : "Tambah Produk"}
      </BottomCta>
    </AppShell>
  );
}
