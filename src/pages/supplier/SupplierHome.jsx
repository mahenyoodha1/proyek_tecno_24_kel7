import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppShell, ScreenHeader, Chip, BottomCta, Skeleton, EmptyState } from "../../components/Shell";
import { ConfirmDialog } from "../../components/Modal";
import {
  getSupplierId,
  clearSupplierId,
  getSupplier,
  listProdukSupplier,
  listRfqMasuk,
  deleteProduk,
  rupiah,
  angka,
  terminLabel,
} from "../../lib/api";
import { rfqLewatBatas } from "../../lib/validate";
import { useToast } from "../../lib/toast";

export default function SupplierHome() {
  const nav = useNavigate();
  const { showToast } = useToast();

  const [sid, setSid] = useState(getSupplierId());
  const [profil, setProfil] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(Boolean(sid));
  const [error, setError] = useState("");
  const [rfqBaru, setRfqBaru] = useState(0);

  // Confirm modals (replacing window.confirm)
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);

  useEffect(() => {
    if (!sid) return;
    let alive = true;
    (async () => {
      const { data: sp, error: e1 } = await getSupplier(sid);
      if (!alive) return;
      if (e1) {
        setError(e1.message);
        setLoading(false);
        return;
      }
      if (!sp) {
        clearSupplierId();
        setSid("");
        setLoading(false);
        return;
      }
      setProfil(sp);
      const [{ data: list, error: e2 }, { data: rfqList }] = await Promise.all([
        listProdukSupplier(sid),
        listRfqMasuk(sid),
      ]);
      if (!alive) return;
      if (e2) setError(e2.message);
      setItems(list || []);
      setRfqBaru(
        (rfqList || []).filter((r) => !r.quote && r.rfqs.status !== "selesai" && !rfqLewatBatas(r.rfqs.deadline)).length
      );
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [sid]);

  async function confirmHapus() {
    if (!deleteTarget) return;
    setDeleting(true);
    const { error: e } = await deleteProduk(deleteTarget.id, sid);
    setDeleting(false);
    if (e) {
      setError(e.message);
      setDeleteTarget(null);
      return;
    }
    setItems((l) => l.filter((p) => p.id !== deleteTarget.id));
    showToast(`Produk "${deleteTarget.nama}" dihapus`);
    setDeleteTarget(null);
  }

  function confirmGantiAkun() {
    clearSupplierId();
    setSid("");
    setProfil(null);
    setItems([]);
    setRfqBaru(0);
    setLogoutOpen(false);
    nav("/supplier/masuk");
  }

  const totalStok = items.reduce((a, p) => a + Number(p.stok || 0), 0);
  const termMin = items.length ? Math.min(...items.map((p) => Number(p.termin_hari || 0))) : null;

  return (
    <AppShell active="akun" onNavigate={(p) => nav(p)} hasCta={Boolean(profil)}>
      <ScreenHeader
        title="Panel Supplier"
        subtitle="Kelola katalog harga akun & penawaran RFQ"
        back
        onBack={() => nav("/")}
        right={
          sid ? (
            <button
              type="button"
              onClick={() => setLogoutOpen(true)}
              className="rounded-full bg-chip px-3 py-2 text-[10.5px] font-bold text-body transition-colors hover:bg-slate-200/80"
            >
              Ganti akun
            </button>
          ) : null
        }
      />

      <div className="px-5">
        {error ? (
          <p className="mb-3 rounded-[14px] bg-amber-soft px-3.5 py-2.5 text-[11px] font-semibold text-amber">{error}</p>
        ) : null}

        {!sid && !loading ? (
          <EmptyState
            icon={
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                <path d="M3 20.5h18M5 20.5V8.5l7-4.5 7 4.5v12" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M9.5 20.5v-5h5v5" strokeLinejoin="round" />
              </svg>
            }
            title="Masuk ke Panel Supplier"
            description="Masuk dengan NIB perusahaan Anda atau daftarkan akun supplier baru untuk mulai mengelola katalog dan menawar RFQ."
            actionLabel="Masuk dengan NIB"
            onAction={() => nav("/supplier/masuk")}
            secondaryLabel="Daftar Supplier"
            onSecondary={() => nav("/supplier/daftar")}
          />
        ) : null}

        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-[132px] w-full rounded-[22px]" />
            <div className="grid grid-cols-3 gap-2.5">
              <Skeleton className="h-[68px] rounded-[16px]" />
              <Skeleton className="h-[68px] rounded-[16px]" />
              <Skeleton className="h-[68px] rounded-[16px]" />
            </div>
            <Skeleton className="h-[74px] w-full rounded-[18px]" />
          </div>
        ) : null}

        {profil ? (
          <>
            {/* Supplier Profile Card */}
            <div
              className="relative overflow-hidden rounded-[22px] p-5 text-white shadow-[0_14px_32px_-10px_rgba(21,128,61,0.42)]"
              style={{ background: "linear-gradient(135deg, #0E6235 0%, #15803D 50%, #22C55E 100%)" }}
            >
              <div className="pointer-events-none absolute -top-10 -right-10 h-32 w-32 rounded-full border-[16px] border-white/10" />
              <div className="relative flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10.5px] font-semibold text-emerald-100">Akun Supplier</p>
                  <p className="mt-0.5 truncate text-[18px] font-extrabold tracking-tight">{profil.nama}</p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5 text-[10px] font-bold backdrop-blur-xs">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                  {profil.status_verifikasi === "terverifikasi" ? "Terverifikasi" : "Pending"}
                </span>
              </div>

              <div className="relative mt-4 grid grid-cols-2 gap-2.5 rounded-[14px] bg-black/15 px-3.5 py-2.5 text-[10.5px]">
                <div className="min-w-0">
                  <span className="block text-[9.5px] font-semibold text-emerald-100/80">NIB</span>
                  <span className="tnum block truncate font-bold text-white">{profil.nib || "—"}</span>
                </div>
                <div className="min-w-0">
                  <span className="block text-[9.5px] font-semibold text-emerald-100/80">NPWP</span>
                  <span className="tnum block truncate font-bold text-white">{profil.npwp || "—"}</span>
                </div>
                <div className="col-span-2 min-w-0 border-t border-white/15 pt-2">
                  <span className="block text-[9.5px] font-semibold text-emerald-100/80">Rekening Pencairan</span>
                  <span className="tnum block truncate font-bold text-white">{profil.rekening || "—"}</span>
                </div>
              </div>
            </div>

            {/* Stats */}
            <div className="mt-3.5 grid grid-cols-3 gap-2.5">
              <Stat value={items.length} label="Produk" />
              <Stat value={angka(totalStok)} label="Total stok" />
              <Stat value={termMin === null ? "—" : termMin === 0 ? "Tunai" : `${termMin} hr`} label="Termin min" />
            </div>

            {/* Permintaan RFQ Masuk Card */}
            <button
              type="button"
              onClick={() => nav("/supplier/rfq")}
              className={`group mt-3.5 flex w-full items-center gap-3.5 rounded-[18px] border px-4 py-3.5 text-left transition-all active:scale-[0.99] ${
                rfqBaru > 0
                  ? "border-brand/40 bg-mint shadow-[0_4px_16px_rgba(22,163,74,0.08)] hover:border-brand"
                  : "border-line bg-white shadow-[0_2px_8px_rgba(11,18,32,0.025)] hover:border-slate-300"
              }`}
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] ${
                  rfqBaru > 0 ? "bg-brand text-white" : "bg-blue-soft text-blue-dark"
                }`}
              >
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 6h16v12H4z" strokeLinejoin="round" />
                  <path d="m4 7 8 6 8-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-extrabold text-ink">Permintaan RFQ Masuk</p>
                <p className="mt-0.5 text-[11px] font-medium text-muted">
                  {rfqBaru > 0
                    ? `${rfqBaru} permintaan baru menunggu penawaran Anda`
                    : "Lihat semua RFQ undangan & kirim penawaran"}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {rfqBaru > 0 ? (
                  <span className="tnum inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-brand px-1.5 text-[10.5px] font-extrabold text-white shadow-xs">
                    {rfqBaru}
                  </span>
                ) : null}
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#7B8A9E"
                  strokeWidth="2.1"
                  className="transition-transform group-hover:translate-x-0.5"
                >
                  <path d="m9 6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </button>

            {/* Product Catalog Header */}
            <div className="mt-6 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-[16px] font-extrabold tracking-tight text-ink">Katalog produk</h2>
                <span className="tnum inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-ink px-1.5 text-[10px] font-bold text-white">
                  {items.length}
                </span>
              </div>
            </div>
            <p className="mt-1 text-[11px] font-medium leading-relaxed text-muted">
              Harga yang Anda isi menjadi harga akun privat buyer (tidak tampil publik).
            </p>

            {/* Product List */}
            <div className="mt-3 space-y-2.5">
              {items.length === 0 ? (
                <EmptyState
                  title="Belum ada produk di katalog"
                  description="Tambahkan produk pertama Anda agar buyer dapat melihat harga akun dan mengundang Anda ke RFQ."
                  actionLabel="Tambah Produk Pertama"
                  onAction={() => nav("/supplier/produk/baru")}
                />
              ) : (
                items.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-[18px] border border-line bg-white p-4 shadow-[0_2px_8px_rgba(11,18,32,0.025)] transition-all hover:border-slate-300"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => nav(`/supplier/produk/${p.id}`)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-[14px] font-extrabold text-ink">{p.nama}</p>
                          {p.grade ? (
                            <span className="shrink-0 rounded-md bg-chip px-1.5 py-0.5 text-[9.5px] font-bold text-body">
                              {p.grade}
                            </span>
                          ) : null}
                        </div>
                        <p className="tnum mt-1 text-[12px] font-bold text-brand-dark">
                          {rupiah(p.harga)}{" "}
                          <span className="font-medium text-muted">
                            / {p.satuan || "kg"} · stok {angka(p.stok)}
                          </span>
                        </p>
                      </button>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => nav(`/supplier/produk/${p.id}`)}
                          aria-label={`Edit ${p.nama}`}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-chip text-body transition-colors hover:bg-slate-200"
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5Z" strokeLinejoin="round" />
                          </svg>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ id: p.id, nama: p.nama })}
                          aria-label={`Hapus ${p.nama}`}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-red-soft text-red transition-colors hover:bg-red-100"
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <Chip tone="green">{terminLabel(p.termin_hari)}</Chip>
                      <Chip tone="blue">Lead {p.lead_hari} hr</Chip>
                      <Chip tone="gray">
                        MOQ {angka(p.moq)} {p.satuan || "kg"}
                      </Chip>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        ) : null}
      </div>

      {profil ? (
        <BottomCta onClick={() => nav("/supplier/produk/baru")} sub="Langsung tampil di katalog akun buyer">
          + Tambah Produk Baru
        </BottomCta>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmHapus}
        title="Hapus Produk?"
        message={`Produk "${deleteTarget?.nama || ""}" akan dihapus permanen dari katalog supplier Anda.`}
        confirmLabel="Ya, Hapus"
        danger
        loading={deleting}
      />

      <ConfirmDialog
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={confirmGantiAkun}
        title="Ganti Akun Supplier?"
        message="Anda akan keluar dari sesi supplier saat ini dan diarahkan ke halaman Masuk Supplier."
        confirmLabel="Keluar & Ganti"
      />
    </AppShell>
  );
}

function Stat({ value, label }) {
  return (
    <div className="rounded-[16px] border border-line/80 bg-mist/75 px-2.5 py-3 text-center">
      <div className="tnum truncate text-[15px] font-extrabold text-ink">{value}</div>
      <div className="mt-0.5 text-[10px] font-semibold text-muted">{label}</div>
    </div>
  );
}
