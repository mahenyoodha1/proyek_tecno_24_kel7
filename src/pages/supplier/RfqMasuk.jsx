import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AppShell, ScreenHeader, Chip } from "../../components/Shell";
import { getSupplierId, listRfqMasuk, rupiah, angka } from "../../lib/api";
import { rfqLewatBatas } from "../../lib/validate";

function statusPenawaran(item) {
  const rfq = item.rfqs;
  const q = item.quote;
  const tutup = rfq.status === "selesai" || rfqLewatBatas(rfq.deadline);
  if (q?.status === "dipilih") return { chip: ["green", "Dipilih buyer"], tombol: "Lihat Penawaran", aktif: true };
  if (q?.status === "ditolak") return { chip: ["gray", "Tidak dipilih"], tombol: "Lihat Penawaran", aktif: true };
  if (q) {
    return {
      chip: ["blue", `Sudah menawar ${rupiah(q.total)}`],
      tombol: tutup ? "Lihat Penawaran" : "Ubah Penawaran",
      aktif: true,
    };
  }
  if (tutup) return { chip: ["amber", "Ditutup"], tombol: "Batas penawaran lewat", aktif: false };
  return { chip: ["green", "Belum menawar"], tombol: "Berikan Penawaran", aktif: true };
}

export default function RfqMasuk() {
  const nav = useNavigate();
  const loc = useLocation();
  const sid = getSupplierId();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(Boolean(sid));
  const [error, setError] = useState("");
  const notice = loc.state?.notice || "";

  useEffect(() => {
    if (!sid) return;
    let alive = true;
    (async () => {
      const { data, error: e } = await listRfqMasuk(sid);
      if (!alive) return;
      if (e) setError(e.message || "Gagal memuat RFQ.");
      setItems(data || []);
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [sid]);

  return (
    <AppShell active="home" onNavigate={(p) => nav(p)}>
      <ScreenHeader title="Permintaan Masuk" back onBack={() => nav("/supplier")} />

      <div className="px-6">
        <p className="mb-4 text-[11px] font-medium text-muted">
          Daftar permintaan penawaran yang dikirim buyer kepada perusahaan Anda.
        </p>

        {notice ? (
          <p className="mb-3 rounded-[14px] bg-soft px-3.5 py-2.5 text-[11px] font-semibold text-brand-dark">{notice}</p>
        ) : null}

        {!sid ? (
          <div className="rounded-[18px] border border-dashed border-[#D5DDE7] bg-[#F9FBFD] px-5 py-8 text-center">
            <p className="text-[13px] font-bold text-ink">Anda belum masuk</p>
            <p className="mt-2 text-[11px] text-muted">Masuk atau daftar sebagai supplier untuk melihat permintaan.</p>
            <button
              onClick={() => nav("/supplier/masuk")}
              className="mt-4 rounded-full bg-brand px-5 py-[10px] text-[12px] font-bold text-white"
            >
              Masuk dengan NIB
            </button>
          </div>
        ) : null}

        {loading ? (
          <p className="rounded-[16px] bg-mist p-5 text-center text-[12px] text-muted">Memuat permintaan...</p>
        ) : null}

        {error ? <p className="mb-3 rounded-[14px] bg-amber-soft p-3 text-[11px] font-semibold text-amber">{error}</p> : null}

        {sid && !loading && !error && items.length === 0 ? (
          <div className="rounded-[18px] border border-dashed border-[#D5DDE7] bg-[#F9FBFD] px-5 py-8 text-center">
            <p className="text-[13px] font-bold text-ink">Belum ada permintaan masuk</p>
            <p className="mt-2 text-[11px] text-muted">RFQ dari buyer akan muncul di halaman ini.</p>
          </div>
        ) : null}

        <div className="space-y-3">
          {items.map((item) => {
            const rfq = item.rfqs;
            const st = statusPenawaran(item);
            return (
              <div key={item.id} className="rounded-[18px] border border-[#E6ECF2] bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-bold text-ink">{rfq.produk}</p>
                    <p className="mt-1 text-[11px] text-muted">
                      {rfq.buyer_name} · Tujuan: {rfq.kota_kirim}
                    </p>
                  </div>
                  <Chip tone={st.chip[0]}>{st.chip[1]}</Chip>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <div className="rounded-[12px] bg-mist p-3">
                    <p className="text-[10px] text-muted">Jumlah</p>
                    <p className="mt-1 text-[12px] font-bold text-ink">{angka(rfq.qty_kg)} {rfq.satuan}</p>
                  </div>
                  <div className="rounded-[12px] bg-mist p-3">
                    <p className="text-[10px] text-muted">Batas penawaran</p>
                    <p className="mt-1 text-[12px] font-bold text-ink">
                      {rfq.deadline ? new Date(rfq.deadline).toLocaleDateString("id-ID") : "-"}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => nav(`/supplier/rfq/${rfq.id}`)}
                  disabled={!st.aktif}
                  className="mt-3 w-full rounded-full bg-brand py-3 text-[12px] font-bold text-white disabled:opacity-50"
                >
                  {st.tombol}
                </button>
              </div>
            );
          })}
        </div>
        <div className="h-4" />
      </div>
    </AppShell>
  );
}
