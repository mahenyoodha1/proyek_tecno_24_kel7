import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppShell, ScreenHeader, PrimaryButton, Chip, Skeleton } from "../../components/Shell";
import { Field } from "../../components/Field";
import { listSuppliersDemo, loginSupplierByNib, setSupplierId } from "../../lib/api";
import { useToast } from "../../lib/toast";

export default function MasukSupplier() {
  const nav = useNavigate();
  const { showToast } = useToast();

  const [nib, setNib] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [demoList, setDemoList] = useState([]);
  const [loadingDemo, setLoadingDemo] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      const { data } = await listSuppliersDemo();
      if (!alive) return;
      setDemoList(data || []);
      setLoadingDemo(false);
    })();
    return () => {
      alive = false;
    };
  }, []);

  async function masuk(overrideNib) {
    const target = overrideNib !== undefined ? overrideNib : nib;
    setError("");
    if (!String(target).trim()) {
      setFieldError("NIB wajib diisi.");
      return;
    }
    setFieldError("");
    setLoading(true);
    try {
      const { data, error: e } = await loginSupplierByNib(target);
      if (e) throw e;
      setSupplierId(data.id);
      showToast(`Masuk sebagai ${data.nama}`);
      nav("/supplier", { replace: true });
    } catch (e) {
      setError(e.message || "Gagal masuk.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell active="akun" onNavigate={(p) => nav(p)} hasCta={false}>
      <ScreenHeader title="Masuk Supplier" subtitle="Akses cepat dengan NIB perusahaan" back onBack={() => nav("/supplier")} />

      <div className="px-5">
        <div className="flex items-start gap-2.5 rounded-[16px] bg-blue-soft/90 px-4 py-3.5 ring-1 ring-blue/10">
          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[10px] bg-white text-blue shadow-xs">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 11v5M12 8v.5" strokeLinecap="round" />
            </svg>
          </div>
          <div>
            <p className="text-[11.5px] font-extrabold text-blue-dark">Masuk mode demo</p>
            <p className="mt-0.5 text-[10.5px] font-medium leading-relaxed text-blue-dark/80">
              Cukup masukkan NIB tanpa kata sandi, atau pilih salah satu akun supplier terdaftar di bawah.
            </p>
          </div>
        </div>

        <div className="mt-4">
          <Field
            label="Nomor Induk Berusaha (NIB)"
            placeholder="Contoh: 1234567890123"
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

        {error ? (
          <p className="mt-3 rounded-[14px] bg-red-soft px-3.5 py-2.5 text-[11.5px] font-semibold text-red">{error}</p>
        ) : null}

        <div className="mt-4">
          <PrimaryButton
            onClick={() => masuk()}
            disabled={loading}
            loading={loading}
            sub="Ganti akun kapan saja dari Panel Supplier"
          >
            {loading ? "Memeriksa NIB…" : "Masuk Panel Supplier"}
          </PrimaryButton>
        </div>

        <button
          type="button"
          onClick={() => nav("/supplier/daftar")}
          className="mt-3 w-full rounded-[15px] border border-line bg-white py-3 text-[12px] font-bold text-brand-dark transition-colors hover:bg-soft/60"
        >
          Belum punya akun? Daftar Supplier Baru
        </button>

        {/* Quick demo account switcher */}
        <div className="mt-6">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.07em] text-muted">
            Pilih cepat akun terdaftar
          </p>
          <div className="mt-2.5 space-y-2">
            {loadingDemo ? (
              <>
                <Skeleton className="h-[60px] w-full rounded-[16px]" />
                <Skeleton className="h-[60px] w-full rounded-[16px]" />
              </>
            ) : demoList.length === 0 ? (
              <p className="rounded-[14px] bg-mist px-4 py-4 text-center text-[11px] font-medium text-muted">
                Belum ada akun supplier tersimpan.
              </p>
            ) : (
              demoList.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setNib(s.nib || "");
                    masuk(s.nib || "");
                  }}
                  className="group flex w-full items-center justify-between gap-3 rounded-[16px] border border-line bg-white px-3.5 py-3 text-left transition-all hover:border-brand/40 hover:bg-mint/50 active:scale-[0.99]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-extrabold text-ink">{s.nama}</p>
                    <p className="tnum mt-0.5 truncate text-[10.5px] font-medium text-muted">NIB: {s.nib || "—"}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Chip tone={s.status_verifikasi === "terverifikasi" ? "green" : "amber"}>
                      {s.status_verifikasi === "terverifikasi" ? "Terverifikasi" : "Pending"}
                    </Chip>
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#7B8A9E"
                      strokeWidth="2.2"
                      className="transition-transform group-hover:translate-x-0.5"
                    >
                      <path d="m9 6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
