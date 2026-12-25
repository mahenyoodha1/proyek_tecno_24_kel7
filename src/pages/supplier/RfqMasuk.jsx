import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AppShell, ScreenHeader, Chip, Skeleton, EmptyState } from "../../components/Shell";
import { getSupplierId, listRfqMasuk, rupiah, angka } from "../../lib/api";
import { rfqLewatBatas } from "../../lib/validate";

function statusPenawaran(item) {
  const rfq = item.rfqs;
  const q = item.quote;
  const tutup = rfq.status === "selesai" || rfqLewatBatas(rfq.deadline);
  if (q?.status === "dipilih") {
    return { bucket: "selesai", chip: ["green", "Dipilih buyer"], tombol: "Lihat Penawaran", aktif: true, primary: false };
  }
  if (q?.status === "ditolak") {
    return { bucket: "selesai", chip: ["gray", "Tidak dipilih"], tombol: "Lihat Penawaran", aktif: true, primary: false };
  }
  if (q) {
    return {
      bucket: "ditawar",
      chip: ["blue", `Ditawar ${rupiah(q.total)}`],
      tombol: tutup ? "Lihat Penawaran" : "Ubah Penawaran",
      aktif: true,
      primary: false,
    };
  }
  if (tutup) {
    return { bucket: "selesai", chip: ["amber", "Ditutup"], tombol: "Batas penawaran lewat", aktif: false, primary: false };
  }
  return { bucket: "baru", chip: ["green", "Belum menawar"], tombol: "Berikan Penawaran", aktif: true, primary: true };
}

export default function RfqMasuk() {
  const nav = useNavigate();
  const loc = useLocation();
  const sid = getSupplierId();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(Boolean(sid));
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("semua");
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

  const enriched = useMemo(() => items.map((item) => ({ item, st: statusPenawaran(item) })), [items]);

  const filtered = useMemo(() => {
    if (filter === "semua") return enriched;
    return enriched.filter(({ st }) => st.bucket === filter);
  }, [enriched, filter]);

  const baruCount = useMemo(() => enriched.filter(({ st }) => st.bucket === "baru").length, [enriched]);

  return (
    <AppShell active="akun" onNavigate={(p) => nav(p)} hasCta={false}>
      <ScreenHeader
        title="Permintaan Masuk"
        subtitle="Undangan RFQ tertutup dari buyer"
        back
        onBack={() => nav("/supplier")}
      />

      <div className="px-5">
        {notice ? (
          <div className="mb-3 flex items-center gap-2 rounded-[14px] bg-soft px-3.5 py-2.5 text-[11.5px] font-bold text-brand-dark ring-1 ring-brand/15">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>{notice}</span>
          </div>
        ) : null}

        {!sid ? (
          <EmptyState
            title="Anda belum masuk"
            description="Masuk dengan NIB atau daftar sebagai supplier untuk melihat permintaan penawaran dari buyer."
            actionLabel="Masuk dengan NIB"
            onAction={() => nav("/supplier/masuk")}
          />
        ) : (
          <>
            {/* Filter pills */}
            <div className="no-scrollbar mb-3.5 flex items-center gap-1.5 overflow-x-auto">
              {[
                { id: "semua", label: `Semua (${items.length})` },
                { id: "baru", label: `Perlu ditawar${baruCount ? ` (${baruCount})` : ""}` },
                { id: "ditawar", label: "Sudah menawar" },
                { id: "selesai", label: "Selesai" },
              ].map((t) => {
                const on = filter === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setFilter(t.id)}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-[11px] font-bold transition-all ${
                      on ? "bg-ink text-white shadow-xs" : "bg-chip text-body hover:bg-slate-200/70"
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            {error ? (
              <p className="mb-3 rounded-[14px] bg-amber-soft px-3.5 py-2.5 text-[11.5px] font-semibold text-amber">
                {error}
              </p>
            ) : null}

            {loading ? (
              <div className="space-y-3">
                <Skeleton className="h-[164px] w-full rounded-[20px]" />
                <Skeleton className="h-[164px] w-full rounded-[20px]" />
              </div>
            ) : !error && filtered.length === 0 ? (
              <EmptyState
                title={items.length === 0 ? "Belum ada permintaan masuk" : "Tidak ada RFQ pada filter ini"}
                description={
                  items.length === 0
                    ? "Ketika buyer membuat RFQ, undangan penawaran akan muncul secara otomatis di halaman ini."
                    : "Ubah filter di atas untuk melihat permintaan lainnya."
                }
                actionLabel={items.length === 0 ? "Kembali ke Panel" : "Tampilkan Semua"}
                onAction={() => (items.length === 0 ? nav("/supplier") : setFilter("semua"))}
              />
            ) : (
              <div className="space-y-3">
                {filtered.map(({ item, st }) => {
                  const rfq = item.rfqs;
                  const satuan = rfq.satuan || "kg";
                  return (
                    <div
                      key={item.id}
                      className="rounded-[20px] border border-line bg-white p-4 shadow-[0_2px_8px_rgba(11,18,32,0.03)]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-[14px] font-extrabold text-ink">{rfq.produk}</p>
                          <p className="mt-1 truncate text-[11px] font-medium text-muted">
                            {rfq.buyer_name} · Tujuan {rfq.kota_kirim}
                          </p>
                        </div>
                        <Chip tone={st.chip[0]} dot>
                          {st.chip[1]}
                        </Chip>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <div className="rounded-[13px] bg-mist px-3 py-2.5">
                          <p className="text-[10px] font-semibold text-muted">Jumlah kebutuhan</p>
                          <p className="tnum mt-0.5 text-[12.5px] font-extrabold text-ink">
                            {angka(rfq.qty_kg)} {satuan}
                          </p>
                        </div>
                        <div className="rounded-[13px] bg-mist px-3 py-2.5">
                          <p className="text-[10px] font-semibold text-muted">Batas penawaran</p>
                          <p className="tnum mt-0.5 text-[12.5px] font-extrabold text-ink">
                            {rfq.deadline
                              ? new Date(rfq.deadline).toLocaleDateString("id-ID", {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                })
                              : "-"}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => nav(`/supplier/rfq/${rfq.id}`)}
                        disabled={!st.aktif}
                        className={`mt-3 w-full rounded-[14px] py-3 text-[12px] font-extrabold transition-all active:scale-[0.99] disabled:opacity-45 ${
                          st.primary
                            ? "bg-gradient-to-r from-brand-dark to-brand text-white shadow-[0_8px_20px_-6px_rgba(22,163,74,0.4)]"
                            : "border border-line bg-mist text-ink hover:bg-slate-100"
                        }`}
                      >
                        {st.tombol}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
