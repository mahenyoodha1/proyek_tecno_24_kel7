import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppShell, ScreenHeader, Chip } from "../components/Shell";
import { listProduk, rupiah, angka, terminLabel } from "../lib/api";

export default function KatalogProduk() {
  const nav = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      const { data, error: e } = await listProduk();
      if (!alive) return;
      if (e) setError(e.message);
      setItems(data || []);
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, []);

  return (
    <AppShell active="home" onNavigate={(p) => nav(p)}>
      <ScreenHeader
        title="Katalog Stok"
        back
        onBack={() => nav("/")}
        right={
          <button className="flex h-10 w-10 items-center justify-center rounded-full bg-chip text-ink">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="6.5" />
              <path d="m16.2 16.2 3.8 3.8" />
            </svg>
          </button>
        }
      />

      <div className="px-6">
        <p className="text-[11.5px] font-medium leading-relaxed text-muted">
          Harga di bawah adalah <b className="font-bold text-body">harga akun Anda</b> — privat per pasangan buyer–supplier, bukan harga publik.
        </p>

        {error ? (
          <p className="mt-3 rounded-[14px] bg-amber-soft px-3.5 py-2.5 text-[11px] font-semibold text-amber">{error}</p>
        ) : null}

        <div className="mt-3.5 space-y-2.5">
          {loading ? (
            <p className="rounded-[16px] border border-dashed border-[#D5DDE7] bg-[#F9FBFD] px-4 py-6 text-center text-[11.5px] font-medium text-muted">
              Memuat katalog…
            </p>
          ) : items.length === 0 ? (
            <div className="rounded-[16px] border border-dashed border-[#D5DDE7] bg-[#F9FBFD] px-4 py-6 text-center">
              <p className="text-[11.5px] font-medium text-muted">Belum ada produk dari supplier terverifikasi.</p>
              <button
                onClick={() => nav("/supplier")}
                className="mt-3 rounded-full bg-soft px-4 py-[7px] text-[11.5px] font-bold text-brand-dark"
              >
                Buka panel supplier
              </button>
            </div>
          ) : (
            items.map((p) => (
              <button
                key={p.id}
                onClick={() => nav(`/katalog/${p.id}`)}
                className="w-full rounded-[16px] border border-[#E6ECF2] bg-white px-3.5 py-3.5 text-left shadow-[0_1px_2px_rgba(15,23,42,0.03)] active:bg-mist"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-soft text-[12px] font-extrabold text-brand-dark">
                    {String(p.suppliers?.nama || "SP").slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13.5px] font-bold leading-snug text-ink">{p.nama}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-[11.5px] font-medium text-muted">
                      <span className="truncate">{p.suppliers?.nama}</span>
                      <ShieldTick />
                      <span className="shrink-0 text-brand-dark">Terverifikasi</span>
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[13.5px] font-extrabold text-ink">{rupiah(p.harga)}</p>
                    <p className="mt-0.5 text-[10.5px] font-medium text-muted">/ {p.satuan || "kg"}</p>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  <Chip tone="green">{terminLabel(p.termin_hari)}</Chip>
                  <Chip tone="blue">Lead {p.lead_hari} hr</Chip>
                  <Chip tone="green">MOQ {angka(p.moq)} {p.satuan || "kg"}</Chip>
                </div>
                <p className="mt-2 text-[10.5px] font-medium text-muted">
                  Stok {angka(p.stok)} {p.satuan || "kg"} · {p.lokasi || "lokasi belum diisi"}
                </p>
              </button>
            ))
          )}
        </div>

        <div className="h-2" />
      </div>
    </AppShell>
  );
}

function ShieldTick() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#15803D" strokeWidth="2">
      <path d="M12 3 20 6v5c0 5-3.5 7.5-8 9-4.5-1.5-8-4-8-9V6l8-3Z" />
      <path d="m9 12 2 2 4-5" />
    </svg>
  );
}
