import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppShell, ScreenHeader, BottomCta } from "../../components/Shell";
import { Field } from "../../components/Field";
import { createSupplier, setSupplierId } from "../../lib/api";
import { validateSupplier, digits } from "../../lib/validate";
import { supabase } from "../../lib/supabase";

const empty = { nama: "", nib: "", npwp: "", rekening: "" };

export default function DaftarSupplier() {
  const nav = useNavigate();
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }));
  };
  // NIB: hanya angka, maksimal 13 digit
  const setNib = (e) => set("nib")({ target: { value: digits(e.target.value).slice(0, 13) } });

  async function handleDaftar() {
    setError("");
    const errs = validateSupplier(form);
    setErrors(errs);
    if (Object.keys(errs).length) {
      setError("Periksa kembali isian yang ditandai merah.");
      return;
    }
    if (!supabase) {
      setError("Supabase belum dikonfigurasi (.env).");
      return;
    }
    setLoading(true);
    try {
      const { data, error: e } = await createSupplier(form);
      if (e) throw e;
      setSupplierId(data.id);
      nav("/supplier");
    } catch (e) {
      setError(e.message || "Gagal mendaftarkan supplier.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell active="home" onNavigate={(p) => nav(p)}>
      <ScreenHeader title="Daftar Supplier" back onBack={() => nav("/supplier")} />

      <div className="px-6">
        <div className="rounded-[16px] bg-blue-soft px-4 py-3">
          <p className="text-[11.5px] font-bold text-blue-dark">Verifikasi otomatis (mode demo)</p>
          <p className="mt-1 text-[10.5px] font-medium leading-relaxed text-blue-dark/80">
            Di produksi, NIB/NPWP dicek manual dulu dan status jadi <b>pending</b>. Untuk demo, supplier langsung
            terverifikasi agar bisa mengisi katalog.
          </p>
        </div>

        <div className="mt-4 space-y-3">
          <Field label="Nama perusahaan" placeholder="PT Sumber Manis" value={form.nama} onChange={set("nama")} error={errors.nama} />
          <Field
            label="NIB"
            placeholder="1234567890123"
            value={form.nib}
            onChange={setNib}
            inputMode="numeric"
            maxLength={13}
            hint="13 digit angka"
            error={errors.nib}
          />
          <Field
            label="NPWP"
            placeholder="11.222.333.4-123.000"
            value={form.npwp}
            onChange={set("npwp")}
            inputMode="numeric"
            maxLength={24}
            hint="15 atau 16 digit (titik dan strip boleh)"
            error={errors.npwp}
          />
          <Field
            label="Rekening bank"
            placeholder="1234-5678-9012 (BCA)"
            value={form.rekening}
            onChange={set("rekening")}
            hint="8-16 digit. Dipakai untuk pencairan termin"
            error={errors.rekening}
          />
        </div>

        {error ? <p className="mt-3 text-[11px] font-semibold text-red-600">{error}</p> : null}
        <div className="h-2" />
      </div>

      <BottomCta onClick={handleDaftar} disabled={loading} sub="Data bisa diubah setelah masuk">
        {loading ? "Mendaftarkan..." : "Daftar & Verifikasi"}
      </BottomCta>
    </AppShell>
  );
}
