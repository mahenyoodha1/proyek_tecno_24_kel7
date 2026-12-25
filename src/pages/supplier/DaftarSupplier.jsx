import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppShell, ScreenHeader, BottomCta } from "../../components/Shell";
import { Field } from "../../components/Field";
import { createSupplier, setSupplierId } from "../../lib/api";
import { validateSupplier, digits } from "../../lib/validate";
import { supabase } from "../../lib/supabase";
import { useToast } from "../../lib/toast";

const empty = { nama: "", nib: "", npwp: "", rekening: "" };

export default function DaftarSupplier() {
  const nav = useNavigate();
  const { showToast } = useToast();

  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }));
  };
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
      showToast(`Selamat bergabung, ${data.nama}! Akun terverifikasi.`);
      nav("/supplier");
    } catch (e) {
      setError(e.message || "Gagal mendaftarkan supplier.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell active="akun" onNavigate={(p) => nav(p)} hasCta>
      <ScreenHeader
        title="Daftar Supplier"
        subtitle="Registrasi identitas usaha terverifikasi"
        back
        onBack={() => nav("/supplier")}
      />

      <div className="px-5">
        <div className="flex items-start gap-2.5 rounded-[16px] bg-blue-soft/90 px-4 py-3.5 ring-1 ring-blue/10">
          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[10px] bg-white text-blue shadow-xs">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
              <path d="M12 3 20 6v5c0 5-3.5 7.5-8 9-4.5-1.5-8-4-8-9V6l8-3Z" strokeLinejoin="round" />
              <path d="m9 12 2 2 4-5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div>
            <p className="text-[11.5px] font-extrabold text-blue-dark">Verifikasi otomatis (mode demo)</p>
            <p className="mt-0.5 text-[10.5px] font-medium leading-relaxed text-blue-dark/80">
              Di produksi, NIB/NPWP dicek manual dengan status <b>pending</b>. Untuk demo, akun langsung terverifikasi agar bisa segera mengisi katalog.
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-3.5 rounded-[20px] border border-line bg-white p-4 shadow-[0_2px_8px_rgba(11,18,32,0.025)]">
          <Field
            label="Nama perusahaan"
            placeholder="PT Sumber Manis"
            value={form.nama}
            onChange={set("nama")}
            error={errors.nama}
          />
          <Field
            label="NIB"
            placeholder="1234567890123"
            value={form.nib}
            onChange={setNib}
            inputMode="numeric"
            maxLength={13}
            suffix={`${form.nib.length}/13`}
            hint="13 digit angka tanpa spasi"
            error={errors.nib}
          />
          <Field
            label="NPWP"
            placeholder="11.222.333.4-123.000"
            value={form.npwp}
            onChange={set("npwp")}
            inputMode="numeric"
            maxLength={24}
            hint="15 atau 16 digit (titik dan strip diperbolehkan)"
            error={errors.npwp}
          />
          <Field
            label="Rekening bank"
            placeholder="1234-5678-9012 (BCA)"
            value={form.rekening}
            onChange={set("rekening")}
            hint="8–16 digit angka. Dipakai untuk pencairan termin"
            error={errors.rekening}
          />
        </div>

        {error ? (
          <p className="mt-3 rounded-[14px] bg-red-soft px-3.5 py-2.5 text-[11.5px] font-semibold text-red">{error}</p>
        ) : null}
      </div>

      <BottomCta onClick={handleDaftar} disabled={loading} loading={loading} sub="Data usaha dapat diperbarui setelah masuk">
        {loading ? "Mendaftarkan…" : "Daftar & Verifikasi"}
      </BottomCta>
    </AppShell>
  );
}
