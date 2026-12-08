import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppShell, ScreenHeader, Chip } from "../components/Shell";
import { listProduk, rupiah, angka, terminLabel } from "../lib/api";

export default function KatalogProduk() {
  const nav = useNavigate();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [keyword, setKeyword] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [filter, setFilter] = useState("semua");
  const [sort, setSort] = useState("termurah");

  async function loadProduk() {
    setLoading(true);
    setError("");

    try {
      const { data, error: e } = await listProduk();

      if (e) {
        setError(e.message || "Gagal memuat katalog produk.");
        setItems([]);
      } else {
        setItems(data || []);
      }
    } catch (err) {
      setError(err.message || "Terjadi kesalahan saat memuat produk.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProduk();
  }, []);

  const filteredItems = useMemo(() => {
    let result = [...items];

    // Pencarian produk, grade, supplier, dan lokasi
    const search = keyword.trim().toLocaleLowerCase("id-ID");

    if (search) {
      result = result.filter((p) => {
        const nama = String(p.nama || "").toLocaleLowerCase("id-ID");
        const grade = String(p.grade || "").toLocaleLowerCase("id-ID");
        const supplier = String(p.suppliers?.nama || "").toLocaleLowerCase("id-ID");
        const lokasi = String(p.lokasi || "").toLocaleLowerCase("id-ID");

        return (
          nama.includes(search) ||
          grade.includes(search) ||
          supplier.includes(search) ||
          lokasi.includes(search)
        );
      });
    }

    // Filter ketersediaan stok
    if (filter === "tersedia") {
      result = result.filter((p) => Number(p.stok) > 0);
    } else if (filter === "stok_habis") {
      result = result.filter((p) => Number(p.stok) <= 0);
    }

    // Pengurutan produk
    result.sort((a, b) => {
      if (sort === "termahal") {
        return Number(b.harga || 0) - Number(a.harga || 0);
      }

      if (sort === "stok_terbanyak") {
        return Number(b.stok || 0) - Number(a.stok || 0);
      }

      return Number(a.harga || 0) - Number(b.harga || 0);
    });

    return result;
  }, [items, keyword, filter, sort]);

  return (
    <AppShell active="home" onNavigate={(p) => nav(p)}>
      <ScreenHeader
        title="Katalog Stok"
        back
        onBack={() => nav("/")}
        right={
          <button
            type="button"
            onClick={() => {
              setShowSearch((v) => !v);
              setKeyword("");
            }}
            aria-label="Cari produk"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-chip text-ink"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="6.5" />
              <path d="m16.2 16.2 3.8 3.8" />
            </svg>
          </button>
        }
      />

      <div className="px-6">
        <p className="text-[11.5px] font-medium leading-relaxed text-muted">
          Harga di bawah adalah{" "}
          <b className="font-bold text-body">harga akun Anda</b> — privat
          per pasangan buyer–supplier, bukan harga publik.
        </p>

        {/* Kolom pencarian */}
        {showSearch && (
          <div className="mt-3">
            <div className="flex items-center gap-2 rounded-[14px] border border-[#E6ECF2] bg-white px-3">
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="11" cy="11" r="6.5" />
                <path d="m16.2 16.2 3.8 3.8" />
              </svg>

              <input
                type="search"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Cari nama produk, supplier, atau lokasi..."
                autoFocus
                className="min-w-0 flex-1 bg-transparent py-3 text-[12px] text-ink outline-none"
              />

              {keyword && (
                <button
                  type="button"
                  onClick={() => setKeyword("")}
                  className="text-[11px] font-semibold text-muted"
                >
                  Hapus
                </button>
              )}
            </div>
          </div>
        )}

        {/* Pesan error */}
        {error && (
          <div className="mt-3 rounded-[14px] bg-amber-soft px-3.5 py-3">
            <p className="text-[11px] font-semibold text-amber">
              {error}
            </p>

            <button
              type="button"
              onClick={loadProduk}
              className="mt-2 text-[11px] font-bold text-brand-dark"
            >
              Coba muat ulang
            </button>
          </div>
        )}

        {/* Filter stok */}
        <div className="mt-4">
          <p className="text-[12px] font-bold text-ink">
            Filter stok
          </p>

          <div className="mt-2 flex flex-wrap gap-2">
            {[
              { id: "semua", label: "Semua" },
              { id: "tersedia", label: "Tersedia" },
              { id: "stok_habis", label: "Stok habis" },
            ].map((item) => (
              <button
                type="button"
                key={item.id}
                onClick={() => setFilter(item.id)}
                className={`rounded-full px-4 py-2 text-[11px] font-semibold ${
                  filter === item.id
                    ? "bg-soft text-brand-dark"
                    : "bg-chip text-muted"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Judul dan pengurutan */}
        <div className="mt-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-[12px] font-bold text-ink">
              Produk pertanian
            </p>

            <p className="mt-0.5 text-[10.5px] text-muted">
              {loading
                ? "Memuat produk..."
                : `${filteredItems.length} produk ditemukan`}
            </p>
          </div>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="max-w-[145px] rounded-full border border-[#E6ECF2] bg-white px-3 py-2 text-[10.5px] font-semibold text-ink outline-none"
          >
            <option value="termurah">Harga termurah</option>
            <option value="termahal">Harga termahal</option>
            <option value="stok_terbanyak">Stok terbanyak</option>
          </select>
        </div>

        {/* Daftar produk */}
        <div className="mt-3.5 space-y-2.5">
          {loading ? (
            <p className="rounded-[16px] border border-dashed border-[#D5DDE7] bg-[#F9FBFD] px-4 py-6 text-center text-[11.5px] font-medium text-muted">
              Memuat katalog...
            </p>
          ) : error ? (
            <p className="rounded-[16px] border border-dashed border-[#D5DDE7] bg-[#F9FBFD] px-4 py-6 text-center text-[11.5px] font-medium text-muted">
              Produk belum dapat dimuat.
            </p>
          ) : filteredItems.length === 0 ? (
            <div className="rounded-[16px] border border-dashed border-[#D5DDE7] bg-[#F9FBFD] px-4 py-6 text-center">
              <p className="text-[11.5px] font-medium text-muted">
                {items.length === 0
                  ? "Belum ada produk dari supplier terverifikasi."
                  : "Produk tidak ditemukan. Coba ubah pencarian atau filter."}
              </p>

              {items.length === 0 && (
                <button
                  type="button"
                  onClick={() => nav("/supplier")}
                  className="mt-3 rounded-full bg-soft px-4 py-[7px] text-[11.5px] font-bold text-brand-dark"
                >
                  Buka panel supplier
                </button>
              )}
            </div>
          ) : (
            filteredItems.map((p) => (
              <button
                type="button"
                key={p.id}
                onClick={() => nav(`/katalog/${p.id}`)}
                className="w-full rounded-[16px] border border-[#E6ECF2] bg-white px-3.5 py-3.5 text-left shadow-[0_1px_2px_rgba(15,23,42,0.03)] active:bg-mist"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-soft text-[12px] font-extrabold text-brand-dark">
                    {String(p.suppliers?.nama || "SP")
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-[13.5px] font-bold leading-snug text-ink">
                      {p.nama}
                    </p>

                    <p className="mt-1 flex items-center gap-1.5 text-[11.5px] font-medium text-muted">
                      <span className="truncate">
                        {p.suppliers?.nama || "Supplier"}
                      </span>

                      <ShieldTick />

                      <span className="shrink-0 text-brand-dark">
                        Terverifikasi
                      </span>
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-[13.5px] font-extrabold text-ink">
                      {rupiah(p.harga)}
                    </p>

                    <p className="mt-0.5 text-[10.5px] font-medium text-muted">
                      / {p.satuan || "kg"}
                    </p>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  <Chip tone="green">
                    {terminLabel(p.termin_hari)}
                  </Chip>

                  <Chip tone="blue">
                    Lead {p.lead_hari} hr
                  </Chip>

                  <Chip tone="green">
                    MOQ {angka(p.moq)} {p.satuan || "kg"}
                  </Chip>
                </div>

                <p className="mt-2 text-[10.5px] font-medium text-muted">
                  Stok {angka(p.stok)} {p.satuan || "kg"} ·{" "}
                  {p.lokasi || "Lokasi belum diisi"}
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
    <svg
      width="11"
      height="11"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#15803D"
      strokeWidth="2"
    >
      <path d="M12 3 20 6v5c0 5-3.5 7.5-8 9-4.5-1.5-8-4-8-9V6l8-3Z" />
      <path d="m9 12 2 2 4-5" />
    </svg>
  );
}
