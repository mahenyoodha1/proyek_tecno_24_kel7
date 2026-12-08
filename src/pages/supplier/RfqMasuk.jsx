import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppShell, ScreenHeader } from "../../components/Shell";
import { getSupplierId, rupiah, angka } from "../../lib/api";
import { supabase } from "../../lib/supabase";

export default function RfqMasuk() {
  const nav = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;

    async function loadRfq() {
      const sid = getSupplierId();

      if (!sid) {
        setError("Silakan masuk melalui Panel Supplier terlebih dahulu.");
        setLoading(false);
        return;
      }

      if (!supabase) {
        setError("Supabase belum terhubung.");
        setLoading(false);
        return;
      }

      try {
        const { data, error: e } = await supabase
          .from("rfq_invites")
          .select(`
            id,
            rfq_id,
            rfqs (
              id,
              produk,
              qty_kg,
              kota_kirim,
              deadline,
              status,
              created_at
            )
          `)
          .eq("supplier_id", sid)
          .order("created_at", { ascending: false });

        if (e) throw e;

        if (alive) {
          setItems((data || []).filter((item) => item.rfqs));
        }
      } catch (e) {
        if (alive) setError(e.message || "Gagal memuat RFQ.");
      } finally {
        if (alive) setLoading(false);
      }
    }

    loadRfq();

    return () => {
      alive = false;
    };
  }, []);

  return (
    <AppShell active="home" onNavigate={(p) => nav(p)}>
      <ScreenHeader
        title="Permintaan Masuk"
        back
        onBack={() => nav("/supplier")}
      />

      <div className="px-6">
        <p className="mb-4 text-[11px] font-medium text-muted">
          Daftar permintaan penawaran yang dikirim buyer kepada perusahaan Anda.
        </p>

        {loading ? (
          <p className="rounded-[16px] bg-mist p-5 text-center text-[12px] text-muted">
            Memuat permintaan...
          </p>
        ) : null}

        {error ? (
          <p className="rounded-[14px] bg-amber-soft p-3 text-[11px] font-semibold text-amber">
            {error}
          </p>
        ) : null}

        {!loading && !error && items.length === 0 ? (
          <div className="rounded-[18px] border border-dashed border-[#D5DDE7] bg-[#F9FBFD] px-5 py-8 text-center">
            <p className="text-[13px] font-bold text-ink">
              Belum ada permintaan masuk
            </p>
            <p className="mt-2 text-[11px] text-muted">
              RFQ dari buyer akan muncul di halaman ini.
            </p>
          </div>
        ) : null}

        <div className="space-y-3">
          {items.map((item) => {
            const rfq = item.rfqs;

            return (
              <div
                key={item.id}
                className="rounded-[18px] border border-[#E6ECF2] bg-white p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[13px] font-bold text-ink">
                      {rfq.produk}
                    </p>
                    <p className="mt-1 text-[11px] text-muted">
                      Tujuan: {rfq.kota_kirim}
                    </p>
                  </div>

                  <span className="rounded-full bg-soft px-3 py-1 text-[10px] font-bold text-brand-dark">
                    {rfq.status}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <div className="rounded-[12px] bg-mist p-3">
                    <p className="text-[10px] text-muted">Jumlah</p>
                    <p className="mt-1 text-[12px] font-bold text-ink">
                      {angka(rfq.qty_kg)} kg
                    </p>
                  </div>

                  <div className="rounded-[12px] bg-mist p-3">
                    <p className="text-[10px] text-muted">Batas penawaran</p>
                    <p className="mt-1 text-[12px] font-bold text-ink">
                      {rfq.deadline
                        ? new Date(rfq.deadline).toLocaleDateString("id-ID")
                        : "-"}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => nav(`/supplier/rfq/${rfq.id}`)}
                  className="mt-3 w-full rounded-full bg-brand py-3 text-[12px] font-bold text-white"
                >
                  Berikan Penawaran
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
