import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppShell, ScreenHeader, Chip, BottomCta } from "../../components/Shell";
import { getSupplierId, clearSupplierId, getSupplier, listProdukSupplier, listRfqMasuk, deleteProduk, rupiah, angka, terminLabel } from "../../lib/api";
import { rfqLewatBatas } from "../../lib/validate";

export default function SupplierHome() {
  const nav = useNavigate();
  const [sid, setSid] = useState(getSupplierId());
  const [profil, setProfil] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(Boolean(sid));
  const [error, setError] = useState("");
  const [rfqBaru, setRfqBaru] = useState(0);

  useEffect(() => {
    if (!sid) {
      setLoading(false);
      return;
    }
    let alive = true;
    (async () => {
      const { data: sp, error: e1 } = await getSupplier(sid);
      if (!alive) return;
      if (e1) {
        // Gangguan koneksi: jangan keluarkan akun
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
      const { data: list, error: e2 } = await listProdukSupplier(sid);
      if (!alive) return;
      if (e2) setError(e2.message);
      setItems(list || []);
      const { data: rfqList } = await listRfqMasuk(sid);
      if (!alive) return;
      setRfqBaru(
        (rfqList || []).filter((r) => !r.quote && r.rfqs.status !== "selesai" && !rfqLewatBatas(r.rfqs.deadline)).length
      );
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [sid]);

  async function hapus(id, nama) {
    if (!window.confirm(`Hapus produk "${nama}"?`)) return;
    const { error: e } = await deleteProduk(id, sid);
    if (e) {
      setError(e.message);
      return;
    }
    setItems((l) => l.filter((p) => p.id !== id));
  }

  function gantiAkun() {
    if (!window.confirm("Keluar dari akun supplier ini?")) return;
    clearSupplierId();
    setSid("");
    setProfil(null);
    setItems([]);
    setRfqBaru(0);
    nav("/supplier/masuk");
  }

  const totalStok = items.reduce((a, p) => a + Number(p.stok || 0), 0);
  const termMin = items.length ? Math.min(...items.map((p) => Number(p.termin_hari || 0))) : 0;

  return (
    <AppShell active="home" onNavigate={(p) => nav(p)}>
      <ScreenHeader
        title="Panel Supplier"
        back
        onBack={() => nav("/")}
        right={
          sid ? (
            <button onClick={gantiAkun} className="rounded-full bg-chip px-3 py-[7px] text-[10.5px] font-bold text-body">
              Ganti akun
            </button>
          ) : null
        }
      />

      <div className="px-6">
        {error ? (
          <p className="mb-3 rounded-[14px] bg-amber-soft px-3.5 py-2.5 text-[11px] font-semibold text-amber">{error}</p>
        ) : null}

        {!sid && !loading ? (
          <div className="rounded-[18px] border border-dashed border-[#D5DDE7] bg-[#F9FBFD] px-5 py-7 text-center">
            <p className="text-[13px] font-bold text-ink">Belum ada akun supplier</p>
            <p className="mx-auto mt-1.5 max-w-[260px] text-[11px] font-medium leading-relaxed text-muted">
              Daftarkan NIB & NPWP dulu. Setelah terverifikasi, Anda bisa mengisi katalog dan harga akun.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                onClick={() => nav("/supplier/masuk")}
                className="rounded-full bg-brand px-5 py-[10px] text-[12px] font-bold text-white"
              >
                Masuk dengan NIB
              </button>
              <button
                onClick={() => nav("/supplier/daftar")}
                className="rounded-full border border-[#E6ECF2] bg-white px-5 py-[10px] text-[12px] font-bold text-brand-dark"
              >
                Daftar Supplier
              </button>
            </div>
          </div>
        ) : null}

        {loading ? (
          <p className="rounded-[16px] border border-dashed border-[#D5DDE7] bg-[#F9FBFD] px-4 py-6 text-center text-[11.5px] font-medium text-muted">
            Memuat data supplier…
          </p>
        ) : null}

        {profil ? (
          <>
            <div
              className="rounded-[20px] px-4 py-4 text-white"
              style={{ background: "linear-gradient(135deg, #15803D 0%, #22C55E 100%)" }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-[16px] font-extrabold tracking-tight">{profil.nama}</p>
                  <p className="mt-1 text-[11px] font-medium text-[#DCFCE7]">NIB {profil.nib}</p>
                </div>
                <span className="shrink-0 rounded-full bg-white/20 px-3 py-[6px] text-[10px] font-bold">
                  {profil.status_verifikasi === "terverifikasi" ? "Terverifikasi" : "Pending"}
                </span>
              </div>
              <div className="mt-3 flex items-end justify-between gap-4">
                <p className="text-[10.5px] font-medium text-[#DCFCE7]/90">NPWP {profil.npwp}</p>
                <p className="text-[10.5px] font-medium text-[#DCFCE7]/90">Rek {profil.rekening}</p>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2.5">
              <Stat value={items.length} label="Produk" />
              <Stat value={angka(totalStok)} label="Total stok" />
              <Stat value={termMin ? `${termMin} hr` : "—"} label="Termin min" />
            </div>

            <button
              onClick={() => nav("/supplier/rfq")}
              className="mt-3 flex w-full items-center justify-between gap-3 rounded-[16px] border border-[#E6ECF2] bg-white px-4 py-3 text-left shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
            >
              <div className="min-w-0">
                <p className="text-[13px] font-bold text-ink">Permintaan masuk</p>
                <p className="mt-0.5 text-[10.5px] font-medium text-muted">
                  {rfqBaru > 0 ? `${rfqBaru} permintaan menunggu penawaran Anda` : "Lihat RFQ dari buyer dan beri penawaran"}
                </p>
              </div>
              {rfqBaru > 0 ? (
                <span className="inline-flex h-[22px] min-w-[22px] shrink-0 items-center justify-center rounded-full bg-brand px-1.5 text-[10px] font-bold text-white">
                  {rfqBaru}
                </span>
              ) : null}
            </button>

            <div className="mt-5 flex items-center gap-2">
              <h2 className="text-[16px] font-extrabold text-ink">Katalog produk</h2>
              <span className="inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-ink px-1.5 text-[10px] font-bold text-white">
                {items.length}
              </span>
            </div>
            <p className="mt-1 text-[10.5px] font-medium leading-relaxed text-muted">
              Harga yang Anda isi = harga akun buyer (privat, tidak tampil publik).
            </p>

            <div className="mt-3 space-y-2.5">
              {items.length === 0 ? (
                <p className="rounded-[16px] border border-dashed border-[#D5DDE7] bg-[#F9FBFD] px-4 py-6 text-center text-[11.5px] font-medium text-muted">
                  Belum ada produk. Tambah produk pertama Anda.
                </p>
              ) : (
                items.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-[16px] border border-[#E6ECF2] bg-white px-3.5 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <button onClick={() => nav(`/supplier/produk/${p.id}`)} className="min-w-0 flex-1 text-left">
                        <p className="truncate text-[13.5px] font-bold text-ink">{p.nama}</p>
                        <p className="mt-1 text-[11px] font-medium text-muted">
                          {rupiah(p.harga)} / {p.satuan || "kg"} · stok {angka(p.stok)}
                        </p>
                      </button>
                      <button
                        onClick={() => hapus(p.id, p.nama)}
                        aria-label={`Hapus ${p.nama}`}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FEF2F2] text-[#B42318]"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13" />
                        </svg>
                      </button>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Chip tone="green">{terminLabel(p.termin_hari)}</Chip>
                      <Chip tone="blue">Lead {p.lead_hari} hr</Chip>
                      <Chip tone="green">MOQ {angka(p.moq)}</Chip>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        ) : null}

        <div className="h-2" />
      </div>

      {profil ? (
        <BottomCta onClick={() => nav("/supplier/produk/baru")} sub="Langsung tampil di katalog buyer">
          Tambah Produk
        </BottomCta>
      ) : null}
    </AppShell>
  );
}

function Stat({ value, label }) {
  return (
    <div className="rounded-[14px] bg-mist px-2 py-2.5 text-center">
      <div className="text-[14px] font-extrabold text-ink">{value}</div>
      <div className="mt-0.5 text-[10px] font-medium text-muted">{label}</div>
    </div>
  );
}
