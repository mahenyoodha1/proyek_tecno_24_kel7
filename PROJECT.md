# Pasok Prima — Dokumentasi Proyek

> **Brand:** Pasok Prima (sebelumnya StokBid) · **Bentuk:** MVP aplikasi web B2B procurement RFQ-first · **Repo/folder:** `stokbid` · **Status:** MVP lokal (belum deploy online)

## Daftar Isi

1. [Ringkasan Produk](#1-ringkasan-produk)
2. [Anggota Tim & Peran](#2-anggota-tim--peran)
3. [Masalah, Solusi, dan Alur RFQ-first](#3-masalah-solusi-dan-alur-rfq-first)
4. [Fitur Utama per Halaman](#4-fitur-utama-per-halaman)
5. [Stack & Arsitektur](#5-stack--arsitektur)
6. [Cara Menjalankan Lokal](#6-cara-menjalankan-lokal)
7. [Struktur Folder](#7-struktur-folder)
8. [Status Implementasi & yang Belum](#8-status-implementasi--yang-belum)
9. [Aset & Tautan Desain](#9-aset--tautan-desain)
10. [Definition of Done & Catatan Pengujian](#10-definition-of-done--catatan-pengujian)

---

## 1. Ringkasan Produk

**Pasok Prima** (sebelumnya **StokBid**) adalah platform B2B procurement berbasis web yang membantu perusahaan buyer mengadakan stok bahan baku secara transparan lewat alur **RFQ-first**: buyer melihat katalog produk dari supplier terverifikasi beserta **harga akun yang privat per pasangan buyer–supplier** (bukan harga publik), membuat satu RFQ, lalu me-*broadcast* RFQ tersebut ke seluruh supplier terverifikasi. Penawaran yang masuk dibandingkan berdasar **total cost of ownership (TCO)** — harga per satuan, total, ongkir, termin tempo, dan lead time — sebelum buyer memilih pemenang, sistem membuat draft **Purchase Order (PO)**, dan halaman konfirmasi PO menampilkan rincian pembayaran serta termin. MVP dikembangkan sebagai aplikasi web React + Vite dengan backend Supabase (PostgreSQL + REST API) agar bisa diakses lewat browser tanpa instalasi, cepat diuji bersama tim, dan mudah dihubungkan ke database.

## 2. Anggota Tim & Peran

**Kelompok 7 KPT – Teknik Informatika 5A**

| No. | Nama Anggota | NPM | Fokus / Peran |
|---|---|---|---|
| 1 | Mahendra Yudha Saputra | 24.0504.0028 | Panel supplier dan data produk |
| 2 | Dita Silviana Umi Damayana | 24.0504.0029 | Katalog produk dan pembuatan RFQ |
| 3 | Rafi Miftah Fauzan | 24.0504.0051 | Perbandingan penawaran, PO, dan integrasi Supabase |

**Rincian kartu tugas:**

- **Mahendra Yudha Saputra** — halaman daftar supplier (demo verifikasi); form/CRUD produk supplier; integrasi data produk supplier ke Supabase; pengujian alur supplier.
- **Dita Silviana Umi Damayana** — halaman katalog dan detail produk; form Buat RFQ (broadcast ke supplier terverifikasi); tampilan ringkasan RFQ dan validasi input; pengujian alur katalog → RFQ.
- **Rafi Miftah Fauzan** — halaman bandingkan penawaran (TCO); halaman konfirmasi PO (draft dari quote terpilih); integrasi Supabase (schema SQL, query/insert RFQ–quote–PO); pengujian alur end-to-end RFQ → penawaran → PO.

> Nama tim diambil dari `README.md` yang ada, bukan placeholder.

## 3. Masalah, Solusi, dan Alur RFQ-first

### 3.1 Masalah

- **Harga tidak transparan & tidak sebanding.** Harga bahan baku B2B bersifat privat per akun buyer–supplier; buyer harus menghubungi supplier satu per satu (telepon/WA) sehingga sulit membandingkan harga secara adil.
- **TCO tidak terlihat.** Ongkir, termin tempo, lead time, dan MOQ sering di luar harga barang, sehingga penawaran murah belum tentu paling hemat.
- **Proses RFQ & PO manual.** Permintaan penawaran tersebar di chat, persetujuan PO dan penomoran dilakukan manual, rawan hilang/tercecer.
- **Supplier kecil sulit terlihat.** Supplier tanpa akses ke buyer terverifikasi sulit memasarkan produknya.

### 3.2 Solusi

- **Satu katalog harga akun.** Buyer melihat produk dari supplier terverifikasi lengkap dengan harga akun (privat), MOQ, lead time, termin, dan stok.
- **Satu RFQ ke banyak supplier.** Buyer membuat RFQ sekali, sistem mengirimkannya (*broadcast*) ke semua supplier terverifikasi lewat tabel `rfq_invites`.
- **Perbandingan TCO.** Penawaran masuk diurutkan dari total termurah; total sudah termasuk ongkir dan biaya termin, dilengkapi chip termin, lead time, dan ongkir.
- **PO otomatis.** Memilih penawaran membuat draft PO (`purchase_orders`) dari quote terpilih, menandai quote lain ditolak, dan menutup RFQ.
- **Panel supplier.** Supplier mendaftar (NIB & NPWP, auto-verifikasi mode demo) dan mengelola katalog + harga akunnya.

### 3.3 Alur RFQ-first

```
Katalog (harga akun) → Detail produk → Buat RFQ (broadcast) → Bandingkan penawaran/TCO → Pilih pemenang → Draft PO → Konfirmasi PO + termin
```

| # | Tahap | Route | Aksi utama | Tabel/Data |
|---|---|---|---|---|
| 1 | Katalog | `/katalog` | Buyer melihat produk supplier terverifikasi + harga akun, MOQ, lead, termin, stok | `supplier_produk` ⋈ `suppliers` |
| 2 | Detail produk | `/katalog/:produkId` | Cek rincian penawaran, stok, kemasan, lalu "Minta Penawaran" | `supplier_produk`, `suppliers` |
| 3 | Buat RFQ | `/rfq/new?produk=:id` | Tentukan qty (kelipatan 100, min MOQ), termin, batas kirim; broadcast ke supplier terverifikasi | insert `rfqs` + `rfq_invites` |
| 4 | Bandingkan penawaran | `/rfq/:rfqId/quotes` | Bandingkan harga/kg, total, ongkir, termin, lead; pilih pemenang | `rfqs`, `quotes` ⋈ `suppliers`; insert `purchase_orders`, update `quotes`, `rfqs` |
| 5 | Konfirmasi PO | `/po/confirm?quote=:quoteId` | Lihat rincian PO (subtotal, ongkir, biaya termin, total, termin), status draft, alur dokumen | `purchase_orders` ⋈ `quotes` ⋈ `suppliers` ⋈ `rfqs` |

**Efek samping saat memilih penawaran (`BandingkanPenawaran.pilih`):**

1. Cek apakah PO untuk `(rfq_id, quote_id)` sudah ada; jika belum, insert `purchase_orders` dengan `status: "draft"`, `approval_level: 1`.
2. Update quote terpilih → `status: "dipilih"`; quote lain di RFQ itu → `status: "ditolak"`.
3. Update RFQ → `status: "selesai"`.
4. Redirect ke `/po/confirm?quote=<quoteId>`.

## 4. Fitur Utama per Halaman

Kerangka UI mobile-first (viewport dirancang `max-w-[390px]`) memakai `AppShell` dengan status bar tiruan, header layar, dan bottom nav 4 item: **Home** (`/`), **RFQ** (`/rfq/new`), **Order** (`/po/confirm`), **Supplier** (`/supplier`).

| Halaman | File | Route |
|---|---|---|
| Dashboard Buyer | `src/pages/DashboardBuyer.jsx` | `/` |
| Katalog Produk | `src/pages/KatalogProduk.jsx` | `/katalog` |
| Detail Produk | `src/pages/DetailProduk.jsx` | `/katalog/:produkId` |
| Buat RFQ | `src/pages/BuatRfq.jsx` | `/rfq/new` |
| Bandingkan Penawaran | `src/pages/BandingkanPenawaran.jsx` | `/rfq/quotes`, `/rfq/:rfqId/quotes` |
| Konfirmasi PO | `src/pages/KonfirmasiPo.jsx` | `/po/confirm` |
| Panel Supplier | `src/pages/supplier/SupplierHome.jsx` | `/supplier` |
| Daftar Supplier | `src/pages/supplier/DaftarSupplier.jsx` | `/supplier/daftar` |
| Produk Baru / Edit Produk | `src/pages/supplier/ProdukForm.jsx` | `/supplier/produk/baru`, `/supplier/produk/:id` |

### 4.1 Dashboard Buyer (`/`)

- Sapaan + nama perusahaan dari data akun (`account`: "Halo, Rafi", "PT Sinar Jaya") dan inisial avatar.
- Kartu **Plafon tempo tersedia** (Rp 180.000.000, terpakai Rp0, status limit aman) — masih mock.
- Tiga tombol cepat: **Buat RFQ** (→ `/rfq/new`), **Katalog** (→ `/katalog`, sub-label jumlah supplier terverifikasi dari Supabase), **Riwayat** (→ `/po/confirm`).
- Daftar **RFQ aktif**: ambil 10 RFQ terbaru dari `rfqs` join hitung `quotes(count)`, chip batas waktu (`Berakhir N hari`, `Berakhir hari ini`, `Lewat batas`), klik menuju `/rfq/:id/quotes`. Jika Supabase kosong, memakai data mock `activeRfqs`.
- CTA bawah: **Buat RFQ Baru**.

### 4.2 Katalog Produk (`/katalog`)

- Memuat `listProduk()`: produk dari supplier berstatus `terverifikasi`, diurutkan harga naik.
- Setiap kartu: inisial & nama supplier + badge "Terverifikasi", nama produk, harga akun + satuan, chip termin, lead, MOQ, serta stok & lokasi.
- Keterangan eksplisit: harga adalah **harga akun Anda**, privat per pasangan buyer–supplier, bukan harga publik.
- State loading, error, dan empty state (tombol ke panel supplier).

### 4.3 Detail Produk (`/katalog/:produkId`)

- Hero stok & lokasi gudang, nama produk, grade/kemasan, supplier terverifikasi ("NIB & NPWP terverifikasi").
- Kartu **Harga akun Anda** (harga + satuan + chip termin + catatan MOQ/lead).
- Tiga fakta: MOQ, Lead kirim, Stok siap.
- Rincian penawaran: termin pembayaran (negosiabel), kemasan, catatan.
- CTA **Minta Penawaran** → `/rfq/new?produk=:id`.
- Data dari `getProduk(id)`; tanpa `produkId` memakai fallback mock `product`.

### 4.4 Buat RFQ (`/rfq/new`, `?produk=:id`)

- Indikator langkah: 1 Barang → 2 Detail → 3 Kirim (visual).
- Kartu barang: nama produk, baris harga akun/MOQ/lead dari produk terpilih.
- **Jumlah**: stepper −/+ kelipatan 100 kg, nilai awal dibulatkan dari MOQ (default 500), minimum `max(100, MOQ)`.
- **Kota kirim** (Magelang) dan **Batas kirim** dari `rfqDraft` (nilai saat dikirim: H+7 hari).
- **Termin diminta**: Tunai / 14 hari / 30 hari / 45 hari; default mengikuti `termin_hari` produk.
- Banner broadcast: "Dikirim ke N supplier terverifikasi" (hasil `listSupplierTerverifikasi()`).
- Estimasi total `qty × harga` (label menyebut "sudah termasuk ongkir").
- Validasi: qty ≥ MOQ, minimal 1 supplier terverifikasi, supabase siap; error ditampilkan.
- Saat kirim: insert `rfqs` (`buyer_name: "PT Sinar Jaya"`, `produk`, `qty_kg`, `kota_kirim`, `deadline`, `termin_hari`, `status: "terkirim"`), insert `rfq_invites` untuk semua supplier terverifikasi, redirect ke `/rfq/:id/quotes`.
- Tombol: "Kirim ke N Supplier" / "Kirim RFQ" / "Mengirim...".

### 4.5 Bandingkan Penawaran (`/rfq/:rfqId/quotes` atau `/rfq/quotes`)

- Tanpa `rfqId`: mengambil RFQ terbaru. Ringkasan produk · qty · kota kirim · batas tanggal.
- Memuat `quotes` per RFQ diurutkan `total` naik, join `suppliers(nama, status_verifikasi)`; quote termurah diberi badge **TERBAIK**, quote berstatus `dipilih` otomatis terpilih.
- Kartu penawaran: inisial & nama supplier, badge verifikasi, harga/kg, total, chip termin (atau "Tunai"), lead, ongkir (format `rb` bila ≥ 1000).
- Seleksi dengan radio visual; tombol aksi menampilkan nama supplier + total + **hemat** dibanding penawaran lain.
- Catatan: "Total sudah termasuk ongkir & biaya termin."
- Empty state "Belum ada penawaran masuk" + tombol kembali ke beranda.
- Memilih → membuat draft PO lalu ke halaman konfirmasi PO.

### 4.6 Konfirmasi PO (`/po/confirm?quote=:quoteId`)

- Memuat `purchase_orders` by `quote_id` beserta nested `quotes`, `suppliers(nama, nib, rekening, status_verifikasi)`, `rfqs(produk, qty_kg, kota_kirim)`.
- Kartu supplier: inisial, nama, badge verifikasi, rekening, badge status PO (**DRAFT** / **DIKIRIM**).
- Rincian pesanan: produk · 1 kg, baris `qty kg × harga`, MOQ & lead, subtotal.
- Rincian biaya: **Subtotal barang**, **Ongkir**, **Biaya termin** (`total − subtotal − ongkir`, minimal 0), **Total dibayar** (hijau), chip termin.
- **Alur dokumen**: PO dibuat → Konfirmasi → Invoice terbit (2 langkah selesai bila bukan draft).
- Draft: peringatan "PO masih draft — konfirmasi diperlukan." Non-draft: `nomor_po` + tanggal dibuat + level approval.
- CTA: "Terima & Lanjut ke Pembayaran" (draft) / "Saya Sudah Terima PO"; saat ini hanya navigasi ke beranda.
- Error state bila `quote` tidak ada / PO tidak ditemukan.

### 4.7 Panel Supplier (`/supplier`)

- Identitas supplier demo disimpan di `localStorage` key `stokbid.supplier_id` (bukan auth).
- Kartu profil: nama, NIB, status verifikasi, NPWP, rekening.
- Statistik: jumlah Produk, Total stok, Termin minimum.
- Daftar katalog produk supplier: nama, harga/satuan, stok, chip termin/lead/MOQ; klik produk → form edit; tombol hapus (konfirmasi) → `deleteProduk`.
- **Ganti akun** menghapus `supplier_id` dari localStorage.
- CTA **Tambah Produk** → `/supplier/produk/baru`.
- Jika belum ada akun: empty state + tombol "Daftar Supplier".

### 4.8 Daftar Supplier (`/supplier/daftar`)

- Info "Verifikasi otomatis (mode demo)" — di produksi NIB/NPWP dicek manual dan berstatus `pending`.
- Field: Nama perusahaan, NIB, NPWP, Rekening bank (wajib).
- Submit `createSupplier` (insert `suppliers` dengan `status_verifikasi: "terverifikasi"`), simpan id ke localStorage, redirect `/supplier`.

### 4.9 Produk Baru / Edit Produk (`/supplier/produk/baru`, `/supplier/produk/:id`)

- Field: Nama produk, Grade, Satuan (default kg), Harga akun (Rp/satuan), MOQ, Stok siap, Lead kirim (hari), Termin (hari; 0 = tunai), Kemasan, Lokasi gudang, Catatan.
- Validasi: nama wajib, harga > 0; edit hanya untuk produk milik supplier aktif (`data.supplier_id === sid`).
- Simpan via `saveProduk` (insert/update `supplier_produk`); redirect `/supplier`.

### 4.10 Komponen bersama

| Komponen | File | Fungsi |
|---|---|---|
| `AppShell`, `StatusBar`, `ScreenHeader`, `Chip`, `PrimaryButton`, `BottomCta` | `src/components/Shell.jsx` | Kerangka mobile 390px, status bar, header + tombol back, chip tone, CTA sticky di atas bottom nav |
| `Field`, `FieldArea` | `src/components/Field.jsx` | Input/textarea berlabel dengan hint |

## 5. Stack & Arsitektur

### 5.1 Stack

| Lapisan | Teknologi | Versi (`package.json`) |
|---|---|---|
| UI | React, React DOM | `^19.3.1` |
| Routing | `react-router-dom` (BrowserRouter) | `^7.18.7` |
| Build | Vite | `^8.4.0` (terpasang 8.4.1) |
| Plugin React | `@vitejs/plugin-react` | `^6.3.0` |
| Styling | Tailwind CSS + `@tailwindcss/vite` | `^4.3.5` |
| Backend/BaaS | `@supabase/supabase-js` | `^2.120.0` |
| Lint | `oxlint` | `^1.94.0` |
| Font | Montserrat (Google Fonts) | — |

- **Bahasa & format:** JavaScript (JSX, ESM `"type": "module"`), tanpa TypeScript.
- **Konfigurasi Vite:** `plugins: [react(), tailwindcss()]`, `server.host: true` (bisa diakses dari jaringan lokal).
- **Tema (`src/index.css`):** token `--color-ink #0B1220`, `--color-body #475569`, `--color-muted #8A97A8`, `--color-brand #16A34A`, `--color-brand-dark #15803D`, `--color-deep #0B3D24`, `--color-soft #ECFDF5`, `--color-blue #2563EB`, `--color-amber #B45309`, `--color-mist #F7FAFC`, `--color-chip #F4F7FA`; background body `#E7ECF2`.
- **Deploy config:** `vercel.json` berisi rewrite SPA `/(.*)` → `/index.html`.

### 5.2 Arsitektur aplikasi

```
index.html
  └─ src/main.jsx (React StrictMode)
       └─ src/App.jsx (BrowserRouter + Routes)
            ├─ src/pages/*.jsx  ──►  src/lib/api.js  ──►  src/lib/supabase.js  ──►  Supabase (Postgres + REST)
            ├─ src/pages/supplier/*.jsx
            ├─ src/components/Shell.jsx, Field.jsx
            └─ fallback: src/lib/data.js (mock) bila env Supabase tidak diisi
```

- **`src/lib/supabase.js`** — membuat client dari `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`; bila env kosong, `supabase = null` sehingga aplikasi memakai data mock di `src/lib/data.js`.
- **`src/lib/api.js`** — lapisan query: `listProduk`, `getProduk`, `listProdukSupplier`, `getSupplier`, `createSupplier`, `saveProduk`, `deleteProduk`, `listSupplierTerverifikasi`, `countSupplierTerverifikasi`; helper format `rupiah`, `angka`, `terminLabel`; helper sesi supplier demo `getSupplierId` / `setSupplierId` / `clearSupplierId` (localStorage).
- **`src/lib/data.js`** — data mock/fallback UI yang diselaraskan dengan desain Figcraft: `account`, `stats`, `activeRfqs`, `product`, `rfqDraft`, `quotes`, `quoteMeta`, `po`.
- Halaman tertentu (Buat RFQ, Bandingkan Penawaran, Konfirmasi PO) memanggil `supabase` langsung untuk insert/update multi-tabel.
- Tidak ada state manager global; state lokal per halaman (`useState`/`useEffect`), navigasi via `useNavigate`.

**Daftar route (`src/App.jsx`):**

| Route | Komponen |
|---|---|
| `/` | `DashboardBuyer` |
| `/katalog` | `KatalogProduk` |
| `/katalog/:produkId` | `DetailProduk` |
| `/rfq/new` | `BuatRfq` |
| `/rfq/quotes` | `BandingkanPenawaran` |
| `/rfq/:rfqId/quotes` | `BandingkanPenawaran` |
| `/po/confirm` | `KonfirmasiPo` |
| `/supplier` | `SupplierHome` |
| `/supplier/daftar` | `DaftarSupplier` |
| `/supplier/produk/baru` | `ProdukForm` |
| `/supplier/produk/:id` | `ProdukForm` |
| `*` | redirect ke `/` |

### 5.3 Skema database Supabase

Sumber: `supabase/migrations/0001_init.sql` dan `supabase/supplier_produk.sql`.

| Tabel | Fungsi | Kolom penting |
|---|---|---|
| `suppliers` | Master supplier (bukan tabel user) | `id` uuid PK, `nama` not null, `nib`, `npwp`, `rekening`, `status_verifikasi` default `pending` (`pending` \| `terverifikasi`), `created_at` |
| `supplier_produk` | Katalog produk + harga akun per supplier | `id` uuid PK, `supplier_id` FK→`suppliers` (cascade), `nama`, `grade`, `satuan` default `kg`, `harga` numeric, `moq` numeric default 100, `lead_hari` int default 3, `termin_hari` int default 30, `stok` numeric, `kemasan`, `lokasi`, `catatan`, `created_at`; index `supplier_produk_supplier_idx` |
| `rfqs` | Permintaan penawaran dari buyer | `id` uuid PK, `buyer_name` default `PT Sinar Jaya`, `produk`, `qty_kg` numeric, `kota_kirim`, `deadline` date, `status` default `draft` (`draft` \| `terkirim` \| `selesai`), `created_at` |
| `rfq_invites` | Broadcast RFQ ke supplier | `id` uuid PK, `rfq_id` FK cascade, `supplier_id` FK cascade, `created_at`, `unique(rfq_id, supplier_id)` |
| `quotes` | Penawaran supplier (sealed, tak saling lihat) | `id` uuid PK, `rfq_id` FK cascade, `supplier_id` FK cascade, `harga_per_kg` numeric, `termin_hari` int, `lead_hari` int, `moq_kg` numeric, `ongkir` numeric default 0, `total` numeric (`harga_per_kg * qty_kg + ongkir`), `catatan`, `status` default `masuk` (`masuk` \| `dipilih` \| `ditolak`), `created_at`, `unique(rfq_id, supplier_id)` |
| `purchase_orders` | PO dari quote terpilih | `id` uuid PK, `rfq_id` FK cascade, `quote_id` FK cascade, `nomor_po` not null, `status` default `draft` (`draft` \| `dikirim` \| `disetujui`), `approval_level` int default 1, `created_at`, `unique(rfq_id, quote_id)` |

**Trigger:** `set_po_number()` (BEFORE INSERT pada `purchase_orders`) mengisi `nomor_po` otomatis dengan format `PO-YYYYMMDD-XXXXXX` (6 karakter awal UUID tanpa strip, uppercase).

**Seed data:**

- `0001_init.sql`: 3 supplier (A & B terverifikasi, C `pending`), 1 RFQ "Gula Pasir Premium" 500 kg (Magelang, deadline 2025-12-12, status `terkirim`), 3 `rfq_invites`, 3 `quotes` (B dipilih, total B Rp7.100.000), 1 PO `dikirim` dari quote Supplier B.
- `supplier_produk.sql`: 4 produk contoh (Supplier A: Gula Pasir Premium, Minyak Goreng Curah; Supplier B: Gula Pasir Premium, Tepung Terigu Serbaguna).

**Keamanan (mode demo):** RLS diaktifkan pada semua tabel, tetapi policy masih permisif untuk role `anon` (`anon_all_suppliers`, `anon_all_rfqs`, `anon_all_rfq_invites`, `anon_all_quotes`, `anon_all_purchase_orders`, `supplier_produk_demo`, semuanya `for all to anon using (true) with check (true)`), ditambah `grant` SELECT/INSERT/UPDATE/DELETE ke `anon`. Wajib diperketat saat Auth aktif.

### 5.4 Catatan selisih skema (perlu diperbaiki)

- **`rfqs.termin_hari` belum ada di DDL.** `BuatRfq.jsx` meng-insert `termin_hari` ke `rfqs` dan `BandingkanPenawaran.jsx` memilih kolom itu, tetapi `0001_init.sql` tidak mendefinisikannya. Tanpa migrasi tambahan, insert RFQ akan gagal (`column "termin_hari" of relation "rfqs" does not exist`). Usulan tambalan:
  ```sql
  alter table public.rfqs add column if not exists termin_hari integer;
  ```
- **Label estimasi tidak sesuai hitungan.** `BuatRfq` menampilkan "sudah termasuk ongkir" padahal estimasi hanya `qty × harga`.
- **Seed `quotes.total` tidak memuat biaya termin** (hanya `harga_per_kg × qty_kg + ongkir`), sehingga `biayaTermin` di halaman PO bernilai Rp0 untuk data seed.

## 6. Cara Menjalankan Lokal

**Prasyarat:**

- Node.js — `package.json` memakai Vite 8.4.x yang mensyaratkan `^20.19.0 || >=22.12.0` (README menulis Node 18+; gunakan minimal Node 20.19 atau 22.12 agar `npm run dev`/`build` tidak gagal). Lingkungan pengembangan terverifikasi memakai Node v22.23.4.
- npm
- Akun/proyek Supabase

**Langkah:**

1. Ambil repository:
   ```bash
   git clone https://github.com/mahenyoodha1/proyek_tecno_24_kel7.git
   cd proyek_tecno_24_kel7
   ```
   (atau langsung dari folder lokal `/home/isee/Documents/proyek techno/stokbid`.)
2. Install dependency:
   ```bash
   npm install
   ```
3. Salin env dan isi kredensial Supabase:
   ```bash
   cp .env.example .env
   ```
   Isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` (Supabase Dashboard → Project Settings → API).

   | Variabel | Contoh | Keterangan |
   |---|---|---|
   | `VITE_SUPABASE_URL` | `https://YOUR_PROJECT.supabase.co` | URL proyek Supabase |
   | `VITE_SUPABASE_ANON_KEY` | `YOUR_SUPABASE_ANON_KEY` | Anon/public key |

   Tanpa env, aplikasi tetap jalan dengan data mock `src/lib/data.js`, tetapi fitur tulis (RFQ, PO, supplier, produk) tidak berfungsi.
4. Jalankan SQL di Supabase SQL Editor (urutan):
   - `supabase/migrations/0001_init.sql`
   - `supabase/supplier_produk.sql`
   - (opsional, lihat §5.4) `alter table public.rfqs add column if not exists termin_hari integer;`
5. Jalankan aplikasi:
   ```bash
   npm run dev
   ```
6. Buka `http://localhost:5173` (default Vite; `server.host: true` sehingga juga tersedia di alamat LAN).

**Script npm:**

| Script | Perintah | Fungsi |
|---|---|---|
| `npm run dev` | `vite` | Server pengembangan |
| `npm run build` | `vite build` | Build produksi ke `dist/` |
| `npm run preview` | `vite preview` | Pratinjau hasil build |
| `npm run lint` | `oxlint` | Lint kode |

**Link:**

- Repository: https://github.com/mahenyoodha1/proyek_tecno_24_kel7
- MVP online: belum dipublikasikan (pengujian lokal)
- Papan kerja Trello: https://trello.com/b/wLMobmqT/%F0%9F%9A%80-proyek-kelompok-technopreneurship

## 7. Struktur Folder

```
stokbid/
├── README.md                    # README tugas (brand lama: StokBid)
├── PROJECT.md                   # Dokumentasi ini
├── package.json                 # Script & dependency
├── package-lock.json
├── vite.config.js               # React + Tailwind plugin, host: true
├── vercel.json                  # Rewrite SPA ke /index.html
├── index.html                   # Entry HTML, font Montserrat, judul "StokBid — B2B RFQ"
├── .env.example                 # VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
├── .oxlintrc.json               # Konfigurasi oxlint
├── docs/
│   └── screenshots/             # 01-beranda.png … 05-po.png
├── public/
│   ├── favicon.svg
│   └── icons.svg
├── src/
│   ├── main.jsx                 # Bootstrap React
│   ├── App.jsx                  # Router & semua route
│   ├── index.css                # Tailwind v4 + token tema
│   ├── components/
│   │   ├── Shell.jsx            # AppShell, nav, header, chip, CTA
│   │   └── Field.jsx            # Field, FieldArea
│   ├── lib/
│   │   ├── supabase.js          # Client Supabase dari env
│   │   ├── api.js               # Query & helper format/sesi supplier
│   │   └── data.js              # Data mock fallback desain
│   └── pages/
│       ├── DashboardBuyer.jsx
│       ├── KatalogProduk.jsx
│       ├── DetailProduk.jsx
│       ├── BuatRfq.jsx
│       ├── BandingkanPenawaran.jsx
│       ├── KonfirmasiPo.jsx
│       └── supplier/
│           ├── SupplierHome.jsx
│           ├── DaftarSupplier.jsx
│           └── ProdukForm.jsx
├── supabase/
│   ├── config.jsonc             # Konfigurasi Supabase CLI
│   ├── migrations/
│   │   └── 0001_init.sql        # Tabel, trigger, RLS, seed
│   └── supplier_produk.sql      # Tabel katalog produk + seed
└── dist/                        # Hasil build (generated)
```

## 8. Status Implementasi & yang Belum

### 8.1 Sudah berjalan dengan Supabase

| Fitur | Bukti di kode |
|---|---|
| Katalog produk supplier terverifikasi | `listProduk()` filter `suppliers.status_verifikasi = terverifikasi`, urut harga |
| Detail produk | `getProduk(id)` join `suppliers` |
| Buat RFQ + broadcast | Insert `rfqs` lalu `rfq_invites` untuk semua supplier terverifikasi |
| Daftar RFQ aktif di beranda | Query `rfqs` + `quotes(count)`, chip deadline |
| Hitung supplier terverifikasi | `countSupplierTerverifikasi()` |
| Bandingkan penawaran (TCO) | Query `quotes` urut `total`, tampilkan ongkir/termin/lead |
| Pilih pemenang → draft PO | Insert `purchase_orders`, update `quotes` (`dipilih`/`ditolak`), update `rfqs` (`selesai`) |
| Konfirmasi PO | Query `purchase_orders` + nested `quotes`/`suppliers`/`rfqs`, hitung subtotal, ongkir, biaya termin |
| Registrasi supplier (demo auto-verifikasi) | `createSupplier()` set `status_verifikasi: "terverifikasi"` |
| CRUD produk supplier | `saveProduk()`, `deleteProduk()`, `listProdukSupplier()` |

### 8.2 Masih hardcode / mock / belum

| Area | Status | Keterangan |
|---|---|---|
| Akun buyer | Hardcode | `account` di `data.js` ("Halo, Rafi", "PT Sinar Jaya", plafon tempo Rp180 juta); `buyer_name` RFQ di-hardcode "PT Sinar Jaya" |
| Statistik & tombol cepat beranda | Hardcode | `stats` di `data.js`; hanya label supplier pada kartu Katalog yang diambil dari Supabase |
| Kota kirim & tanggal batas RFQ | Hardcode | Kota "Magelang" dari `rfqDraft`; tampilan deadline dari `data.js`, nilai tersimpan H+7 hari |
| Estimasi total RFQ | Parsial | `qty × harga`, belum memasukkan ongkir |
| Login/Auth & role buyer–supplier | Belum | Tidak ada Supabase Auth; supplier demo memakai `localStorage` `stokbid.supplier_id` |
| Input penawaran oleh supplier (UI) | Belum | Quote berasal dari seed SQL |
| Konfirmasi/terima PO | Belum | Tombol di halaman PO hanya navigasi ke beranda, tidak mengubah `purchase_orders.status`; invoice belum ada |
| Notifikasi realtime | Belum | Tidak ada Supabase Realtime / notifikasi |
| Pembayaran / gateway & pencairan termin | Belum | Termin hanya ditampilkan sebagai simulasi |
| RLS produksi per user | Belum | Policy `anon` permisif untuk semua tabel (mode demo) |
| Deploy online | Belum | `vercel.json` sudah ada, tetapi MVP belum dipublikasikan |
| Branding | Belum konsisten | Kode, judul halaman (`StokBid — B2B RFQ`), key localStorage, dan README masih memakai nama StokBid; brand baru Pasok Prima belum diterapkan ke UI |
| Kolom `rfqs.termin_hari` | Perlu migrasi | Dipakai kode tetapi belum ada di `0001_init.sql` (§5.4) |

### 8.3 Hal yang sengaja belum dibuat (alasan, dari README)

| Fitur | Alasan Belum Dibuat |
|---|---|
| Login/Auth & role buyer-supplier | Fokus MVP pada alur RFQ→PO; mode demo 1 akun |
| Pembayaran otomatis / gateway | Transaksi & termin masih simulasi |
| Input penawaran oleh supplier (UI) | Penawaran demo berasal dari seed data |
| Notifikasi realtime | Belum terhubung layanan notifikasi |
| RLS produksi per user | RLS demo (`anon`) untuk kemudahan uji; perlu diperketat saat Auth aktif |
| Deploy online | Pengujian dilakukan lokal; deploy butuh konfigurasi env/hosting |

## 9. Aset & Tautan Desain

**Lokasi aset:** `/home/isee/kuliah/technopreneurship/b2b-mvp/`

| Aset | Path | Keterangan |
|---|---|---|
| File Figma | `/home/isee/kuliah/technopreneurship/b2b-mvp/figma/StokBid-5-Layar-RFQ.fig` | Sumber desain 5 layar RFQ |
| SVG layar 1 | `/home/isee/kuliah/technopreneurship/b2b-mvp/figma/svg/1 · Lihat katalog (harga akun).svg` | Katalog dengan harga akun |
| SVG layar 2 | `/home/isee/kuliah/technopreneurship/b2b-mvp/figma/svg/2 · Dashboard buyer.svg` | Dashboard buyer |
| SVG layar 3 | `/home/isee/kuliah/technopreneurship/b2b-mvp/figma/svg/3 · Buat RFQ.svg` | Form Buat RFQ |
| SVG layar 4 | `/home/isee/kuliah/technopreneurship/b2b-mvp/figma/svg/4 · Bandingkan TCO & pilih.svg` | Perbandingan TCO & pemilihan |
| SVG layar 5 | `/home/isee/kuliah/technopreneurship/b2b-mvp/figma/svg/5 · Konfirmasi PO (draft).svg` | Konfirmasi PO draft |
| Folder ekstrak Figma | `/home/isee/kuliah/technopreneurship/b2b-mvp/StokBid-5-Layar-RFQ/` | `document.json`, `thumbnail.png` |
| Sumber Figcraft | `/home/isee/kuliah/technopreneurship/b2b-mvp/StokBid-5-Layar-RFQ.figcraft` | File kerja Figcraft |
| Pratinjau PNG 5 layar | `/home/isee/kuliah/technopreneurship/b2b-mvp/StokBid-5-Layar-RFQ.png` | Render gabungan |
| Wireframe mobile | `/home/isee/kuliah/technopreneurship/b2b-mvp/wireframe-mobile.html` + `.png` | Wireframe awal |
| Wireframe Figcraft | `/home/isee/kuliah/technopreneurship/b2b-mvp/wireframe-figcraft.png` | Render wireframe |
| Flow & alasan | `/home/isee/kuliah/technopreneurship/b2b-mvp/flow-why.html` | Dokumen alur/rasional |
| Slide | `/home/isee/kuliah/technopreneurship/b2b-mvp/slide1.png`, `slide2.png` | Materi presentasi |

**Pemetaan layar desain → implementasi:**

| Layar desain | Implementasi |
|---|---|
| 1 · Lihat katalog (harga akun) | `src/pages/KatalogProduk.jsx` (`/katalog`) + `DetailProduk.jsx` |
| 2 · Dashboard buyer | `src/pages/DashboardBuyer.jsx` (`/`) |
| 3 · Buat RFQ | `src/pages/BuatRfq.jsx` (`/rfq/new`) |
| 4 · Bandingkan TCO & pilih | `src/pages/BandingkanPenawaran.jsx` (`/rfq/:rfqId/quotes`) |
| 5 · Konfirmasi PO (draft) | `src/pages/KonfirmasiPo.jsx` (`/po/confirm`) |

**Tangkapan layar aplikasi:** `docs/screenshots/01-beranda.png`, `02-katalog.png`, `03-buat-rfq.png`, `04-penawaran.png`, `05-po.png`.

## 10. Definition of Done & Catatan Pengujian

### 10.1 Definition of Done (DoD) Tim

MVP Pasok Prima (StokBid) dinyatakan selesai apabila:

- [x] Buyer dapat melihat katalog produk dari supplier terverifikasi.
- [x] Buyer dapat membuat RFQ dan mengirimnya (broadcast) ke supplier.
- [x] Buyer dapat membandingkan penawaran (harga/kg, total, termin, lead time, ongkir) dan memilih pemenang.
- [x] Sistem membuat draft PO dari penawaran terpilih dan menampilkan halaman konfirmasi PO.
- [x] Supplier dapat mendaftar (mode demo auto-verifikasi) dan mengelola produk.
- [x] Fitur utama dapat dicoba melalui browser.
- [x] Dokumentasi aplikasi tersedia (`README.md`, `PROJECT.md`).

> Centang menandai kriteria yang sudah tersedia di kode. Catatan: kriteria PO terpenuhi sampai tahap draft/konfirmasi tampilan; aksi "Terima PO" belum mengubah status di database.

### 10.2 Tabel Catatan Uji Pengguna (dari README)

| No. | Pengguna | Fitur yang Diuji | Hasil Pengujian | Masukan |
|---|---|---|---|---|
| 1 | Penguji 1 | Katalog & detail produk | Berhasil menampilkan produk dan detail dari Supabase | - |
| 2 | Penguji 2 | Buat RFQ / broadcast | RFQ berhasil dibuat dan masuk ke daftar penawaran | Tambah validasi input qty |
| 3 | Penguji 3 | Bandingkan penawaran & pilih | Penawaran tampil, bisa pilih dan lanjut ke PO | Perjelas label termin/ongkir |
| 4 | Penguji 4 | Konfirmasi PO | Halaman PO menampilkan data dari quote terpilih | - |
| 5 | Penguji 5 | Panel supplier (daftar & produk) | Supplier bisa daftar dan tambah produk (setelah policy RLS demo) | Perlu mode login supplier |

*Catatan: hasil pengujian diisi berdasarkan uji coba langsung.*

### 10.3 Tindak lanjut prioritas

1. Tambah kolom `termin_hari` ke `rfqs` (atau sesuaikan kode) agar alur Buat RFQ tidak gagal.
2. Terapkan branding **Pasok Prima** ke UI/`index.html`/`README.md` (kode & key localStorage dapat dipertahankan).
3. Aktifkan Supabase Auth + RLS per user; ganti sesi supplier demo `localStorage`.
4. Tambah UI input penawaran supplier dan aksi konfirmasi PO yang mengubah status.
5. Perbaiki label estimasi ongkir di Buat RFQ dan konsistensi perhitungan biaya termin.
6. Deploy online (Vercel sudah disiapkan lewat `vercel.json`).

---

**Pasok Prima (StokBid) — RFQ & pemesanan stok B2B yang transparan.**
