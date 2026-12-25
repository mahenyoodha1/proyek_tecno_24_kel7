import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppShell, ScreenHeader, Chip, Skeleton, EmptyState, VerifiedBadge } from "../components/Shell";
import { listProduk, rupiah, angka, terminLabel } from "../lib/api";

export default function KatalogProduk() {
  const nav = useNavigate();
  const searchRef = useRef(null);

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [keyword, setKeyword] = useState("");
  const [filter, setFilter] = useState("semua");
  const [sort, setSort] = useState("termurah");
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { data, error: e } = await listProduk();
        if (!alive) return;
        if (e) {
          setError(e.message || "Gagal memuat katalog produk.");
          setItems([]);
        } else {
          setError("");
          setItems(data || []);
        }
      } catch (err) {
        if (!alive) return;
        setError(err.message || "Terjadi kesalahan saat memuat produk.");
        setItems([]);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [reloadTick]);

  function reloadProduk() {
    setLoading(true);
    setError("");
    setReloadTick((t) => t + 1);
  }

  const filteredItems = useMemo(() => {
    let result = [...items];

    const search = keyword.trim().toLocaleLowerCase("id-ID");
    if (search) {
      result = result.filter((p) => {
        const nama = String(p.nama || "").toLocaleLowerCase("id-ID");
        const grade = String(p.grade || "").toLocaleLowerCase("id-ID");
        const supplier = String(p.suppliers?.nama || "").toLocaleLowerCase("id-ID");
        const lokasi = String(p.lokasi || "").toLocaleLowerCase("id-ID");
        return nama.includes(search) || grade.includes(search) || supplier.includes(search) || lokasi.includes(search);
      });
    }

    if (filter === "tersedia") {
      result = result.filter((p) => Number(p.stok) > 0);
    } else if (filter === "stok_habis") {
      result = result.filter((p) => Number(p.stok) <= 0);
    }

    result.sort((a, b) => {
      if (sort === "termahal") return Number(b.harga || 0) - Number(a.harga || 0);
      if (sort === "stok_terbanyak") return Number(b.stok || 0) - Number(a.stok || 0);
      if (sort === "lead_tercepat") return Number(a.lead_hari || 999) - Number(b.lead_hari || 999);
      return Number(a.harga || 0) - Number(b.harga || 0);
    });

    return result;
  }, [items, keyword, filter, sort]);

  return (
    <AppShell active="rfq" onNavigate={(p) => nav(p)} hasCta={false}>
      <ScreenHeader
        title="Katalog Stok"
        subtitle="Harga akun privat · Supplier terverifikasi"
        back
        onBack={() => nav("/")}
        right={
          <button
            type="button"
            onClick={() => searchRef.current?.focus()}
            aria-label="Fokus pencarian"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-chip text-ink transition-colors hover:bg-slate-200/80 active:scale-95"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="6.5" />
              <path d="m16.2 16.2 3.8 3.8" strokeLinecap="round" />
            </svg>
          </button>
        }
      />

      <div className="px-5">
        {/* Privacy callout */}
        <div className="flex items-start gap-2.5 rounded-[16px] bg-soft/85 px-3.5 py-3 ring-1 ring-brand/15">
          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[10px] bg-white text-brand-dark shadow-xs">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
              <rect x="4" y="11" width="16" height="10" rx="2.5" />
              <path d="M8 11V7.5a4 4 0 0 1 8 0V11" strokeLinecap="round" />
            </svg>
          </div>
          <p className="text-[11px] font-medium leading-relaxed text-deep/90">
            Menampilkan <b className="font-bold text-deep">harga akun Anda</b> — privat per pasangan buyer–supplier, bukan harga publik.
          </p>
        </div>

        {/* Search bar */}
        <div className="mt-3">
          <div className="flex items-center gap-2 rounded-[15px] border border-line bg-white px-3.5 transition-all focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/10">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#7B8A9E" strokeWidth="2">
              <circle cx="11" cy="11" r="6.5" />
              <path d="m16.2 16.2 3.8 3.8" strokeLinecap="round" />
            </svg>
            <input
              ref={searchRef}
              type="search"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Cari produk, grade, supplier, lokasi…"
              className="min-w-0 flex-1 bg-transparent py-3 text-[12.5px] font-medium text-ink outline-none placeholder:text-muted"
            />
            {keyword ? (
              <button
                type="button"
                onClick={() => setKeyword("")}
                className="rounded-full bg-chip px-2.5 py-1 text-[10.5px] font-bold text-body hover:bg-slate-200"
              >
                Hapus
              </button>
            ) : null}
          </div>
        </div>

        {/* Error banner */}
        {error ? (
          <div className="mt-3 flex items-center justify-between gap-3 rounded-[14px] bg-amber-soft px-3.5 py-3">
            <p className="text-[11px] font-semibold text-amber">{error}</p>
            <button
              type="button"
              onClick={reloadProduk}
              className="shrink-0 rounded-full bg-white px-3 py-1 text-[10.5px] font-bold text-amber shadow-xs"
            >
              Muat ulang
            </button>
          </div>
        ) : null}

        {/* Filter pills + Sort */}
        <div className="mt-3.5 flex items-center justify-between gap-2">
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
            {[
              { id: "semua", label: "Semua" },
              { id: "tersedia", label: "Tersedia" },
              { id: "stok_habis", label: "Habis" },
            ].map((item) => {
              const on = filter === item.id;
              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => setFilter(item.id)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-[11px] font-bold transition-all ${
                    on
                      ? "bg-ink text-white shadow-xs"
                      : "bg-chip text-body hover:bg-slate-200/70"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Urutkan produk"
            className="shrink-0 rounded-full border border-line bg-white px-3 py-1.5 text-[11px] font-bold text-ink outline-none focus:border-brand"
          >
            <option value="termurah">Termurah</option>
            <option value="termahal">Termahal</option>
            <option value="lead_tercepat">Lead tercepat</option>
            <option value="stok_terbanyak">Stok terbanyak</option>
          </select>
        </div>

        <p className="mt-3 text-[11px] font-semibold text-muted">
          {loading ? "Memuat katalog stok…" : `${filteredItems.length} produk tersedia untuk RFQ`}
        </p>

        {/* Product List */}
        <div className="mt-2.5 space-y-3">
          {loading ? (
            <>
              <Skeleton className="h-[132px] w-full rounded-[18px]" />
              <Skeleton className="h-[132px] w-full rounded-[18px]" />
              <Skeleton className="h-[132px] w-full rounded-[18px]" />
            </>
          ) : error ? (
            <EmptyState
              title="Produk belum dapat dimuat"
              description="Periksa koneksi internet atau konfigurasi Supabase Anda."
              actionLabel="Coba Lagi"
              onAction={reloadProduk}
            />
          ) : filteredItems.length === 0 ? (
            <EmptyState
              icon={
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                  <circle cx="11" cy="11" r="6.5" />
                  <path d="m16.2 16.2 3.8 3.8" strokeLinecap="round" />
                </svg>
              }
              title={items.length === 0 ? "Belum ada produk katalog" : "Produk tidak ditemukan"}
              description={
                items.length === 0
                  ? "Tambahkan produk lewat Panel Supplier terverifikasi agar tampil di katalog buyer."
                  : "Coba kata kunci lain atau ubah filter stok di atas."
              }
              actionLabel={items.length === 0 ? "Buka Panel Supplier" : "Reset Filter"}
              onAction={() => {
                if (items.length === 0) nav("/supplier");
                else {
                  setKeyword("");
                  setFilter("semua");
                }
              }}
            />
          ) : (
            filteredItems.map((p) => {
              const inStock = Number(p.stok) > 0;
              return (
                <button
                  type="button"
                  key={p.id}
                  onClick={() => nav(`/katalog/${p.id}`)}
                  className="group w-full rounded-[20px] border border-line bg-white p-4 text-left shadow-[0_2px_8px_rgba(11,18,32,0.03)] transition-all duration-150 hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-[0_10px_24px_rgba(11,18,32,0.07)] active:scale-[0.99]"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-soft text-[12.5px] font-extrabold text-brand-dark ring-1 ring-brand/10">
                      {String(p.suppliers?.nama || "SP")
                        .replace(/^PT\s+/i, "")
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-[14px] font-extrabold leading-snug text-ink">{p.nama}</p>
                        {p.grade ? (
                          <span className="shrink-0 rounded-md bg-chip px-1.5 py-0.5 text-[9.5px] font-bold text-body">
                            {p.grade}
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-[11px] font-medium text-muted">
                        <span className="truncate">{p.suppliers?.nama || "Supplier"}</span>
                        <span>·</span>
                        <VerifiedBadge compact />
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="tnum text-[15px] font-extrabold tracking-tight text-ink">{rupiah(p.harga)}</p>
                      <p className="mt-0.5 text-[10px] font-semibold text-muted">/ {p.satuan || "kg"}</p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <Chip tone="green">{terminLabel(p.termin_hari)}</Chip>
                    <Chip tone="blue">Lead {p.lead_hari} hr</Chip>
                    <Chip tone="gray">
                      MOQ {angka(p.moq)} {p.satuan || "kg"}
                    </Chip>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-line/70 pt-2.5 text-[10.5px] font-medium text-muted">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span className={`h-2 w-2 shrink-0 rounded-full ${inStock ? "bg-brand" : "bg-red"}`} />
                      <span className="tnum shrink-0 font-semibold text-body">
                        {inStock ? `${angka(p.stok)} ${p.satuan || "kg"}` : "Stok habis"}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="truncate">{p.lokasi || "Lokasi belum diisi"}</span>
                    </div>
                    <span className="shrink-0 font-bold text-brand-dark transition-transform group-hover:translate-x-0.5">
                      Detail →
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </AppShell>
  );
}
