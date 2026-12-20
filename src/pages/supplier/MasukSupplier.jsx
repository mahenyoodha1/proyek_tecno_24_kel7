import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppShell, ScreenHeader, BottomCta } from "../../components/Shell";
import { Field } from "../../components/Field";
import { loginSupplierByNib, setSupplierId } from "../../lib/api";

export default function MasukSupplier() {
  const nav = useNavigate();
  const [nib, setNib] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function masuk() {
    setError("");
    if (!nib.trim()) {
      setFieldError("NIB wajib diisi.");
      return;
    }
    setFieldError("");
    setLoading(true);
    try {
      const { data, error: e } = await loginSupplierByNib(nib);
      if (e) throw e;
      setSupplierId(data.id);
      nav("/supplier", { replace: true });
    } catch (e) {
      setError(e.message || "Gagal masuk.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell active="home" onNavigate={(p) => nav(p)}>
      <ScreenHeader title="Masuk Supplier" back onBack={() => nav("/supplier")} />

      <div className="px-6">
        <div className="rounded-[16px] bg-blue-soft px-4 py-3">
          <p className="text-[11.5px] font-bold text-blue-dark">Masuk mode demo</p>
          <p className="mt-1 text-[10.5px] font-medium leading-relaxed text-blue-dark/80">
            Cukup dengan NIB, tanpa kata sandi. Di produksi, bagian ini diganti dengan login sungguhan.
          </p>
        </div>

        <div className="mt-4">
          <Field
            label="NIB"
            placeholder="NIB yang dipakai saat mendaftar"
            value={nib}
            onChange={(e) => {
              setNib(e.target.value);
              if (fieldError) setFieldError("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !loading) masuk();
            }}
            error={fieldError}
          />
        </div>

        {error ? <p className="mt-3 text-[11px] font-semibold text-red-600">{error}</p> : null}

        <button
          onClick={() => nav("/supplier/daftar")}
          className="mt-4 w-full rounded-full border border-[#E6ECF2] bg-white py-[11px] text-[12px] font-bold text-brand-dark"
        >
          Belum punya akun? Daftar supplier
        </button>
        <div className="h-2" />
      </div>

      <BottomCta onClick={masuk} disabled={loading} sub="Ganti akun kapan saja dari Panel Supplier">
        {loading ? "Memeriksa..." : "Masuk"}
      </BottomCta>
    </AppShell>
  );
}
