# Pasok Prima

Pasok Prima adalah platform B2B berbasis web untuk membantu perusahaan membuat RFQ, membandingkan penawaran supplier, dan mengonfirmasi Purchase Order (PO) stok secara transparan.

## 1. Nama Produk dan Anggota Tim

**Nama Produk:** Pasok Prima

**Kelompok 7 KPT – Teknik Informatika 5A**

| No. | Nama Anggota | NPM |
|---|---|---|
| 1 | Mahendra Yudha Saputra | 24.0504.0028 |
| 2 | Dita Silviana Umi Damayana | 24.0504.0029 |
| 3 | Rafi Miftah Fauzan | 24.0504.0051 |

### Kartu Anggota

**1. Mahendra Yudha Saputra**

Fokus: Panel supplier dan data produk

- Kartu: Implementasi halaman daftar supplier (demo verifikasi).
- Kartu: Implementasi form/CRUD produk supplier.
- Kartu: Integrasi data produk supplier ke Supabase.
- Kartu: Pengujian alur supplier.

**2. Dita Silviana Umi Damayana**

Fokus: Katalog produk dan pembuatan RFQ

- Kartu: Implementasi halaman katalog dan detail produk.
- Kartu: Implementasi form Buat RFQ (broadcast ke supplier terverifikasi).
- Kartu: Tampilan ringkasan RFQ dan validasi input.
- Kartu: Pengujian alur katalog → RFQ.

**3. Rafi Miftah Fauzan**

Fokus: Perbandingan penawaran, PO, dan integrasi Supabase

- Kartu: Implementasi halaman bandingkan penawaran (TCO).
- Kartu: Implementasi halaman konfirmasi PO (draft dari quote terpilih).
- Kartu: Integrasi Supabase (schema SQL, query/insert RFQ-quote-PO).
- Kartu: Pengujian alur end-to-end RFQ → penawaran → PO.

## 2. Bentuk MVP dan Alasan Pemilihan

MVP Pasok Prima dikembangkan sebagai aplikasi web menggunakan **React + Vite** dengan backend **Supabase** (PostgreSQL + REST API).

Bentuk web dipilih karena dapat diakses lewat browser tanpa instalasi tambahan, cepat diuji bersama tim, dan mudah dihubungkan ke database Supabase untuk data RFQ, penawaran, dan PO.

Fokus MVP: alur RFQ-first (broadcast RFQ ke supplier terverifikasi → bandingkan penawaran/TCO → pilih → konfirmasi PO). Harga bersifat privat per akun (bukan harga publik).

## 3. Cara Menjalankan atau Membuka MVP

**Persyaratan:**
- Node.js versi 18 atau lebih baru
- npm
- Akun/proyek Supabase (untuk database)

**Langkah menjalankan:**

1. Clone repository:
   ```bash
   git clone https://github.com/mahenyoodha1/proyek_tecno_24_kel7.git
   cd proyek_tecno_24_kel7
   ```
2. Install dependency:
   ```bash
   npm install
   ```
3. Salin env dan isi kredensial Supabase:
   ```bash
   cp .env.example .env
   ```
   Isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` (Supabase Dashboard → Project Settings → API).
4. Jalankan migration SQL di Supabase SQL Editor (urutan):
   - `supabase/migrations/0001_init.sql`
   - `supabase/supplier_produk.sql`
   - `supabase/revisi_validasi_supplier.sql` (aturan data & NIB unik)
   - `supabase/migrations/0002_rfqs_termin.sql` (wajib untuk RFQ)
   - `supabase/migrations/0003_quotes_validasi.sql` (aturan data penawaran)
   - `supabase/migrations/0004_rfqs_satuan.sql` (wajib, satuan kg/kL)
5. Jalankan aplikasi:
   ```bash
   npm run dev
   ```
6. Buka alamat yang ditampilkan Vite di browser (default `http://localhost:5173`).

**Link Repository:** https://github.com/mahenyoodha1/proyek_tecno_24_kel7

**Link MVP:** Belum dipublikasikan secara online. Aplikasi dijalankan secara lokal untuk pengujian.

**Menjalankan tes validasi supplier:** `npm test`

Skenario uji manual panel supplier ada di `docs/uji-panel-supplier.md`.

## 4. Definition of Done (DoD) Tim

MVP Pasok Prima dinyatakan selesai apabila:
- Buyer dapat melihat katalog produk dari supplier terverifikasi.
- Buyer dapat membuat RFQ dan mengirimnya (broadcast) ke supplier.
- Buyer dapat membandingkan penawaran (harga/kg, total, termin, lead time, ongkir) dan memilih pemenang.
- Sistem membuat draft PO dari penawaran terpilih dan menampilkan halaman konfirmasi PO.
- Supplier dapat mendaftar (mode demo auto-verifikasi) dan mengelola produk.
- Fitur utama dapat dicoba melalui browser.
- Dokumentasi aplikasi tersedia.

## 5. Tabel Catatan Uji Pengguna

| No. | Pengguna | Fitur yang Diuji | Hasil Pengujian | Masukan |
|---|---|---|---|---|
| 1 | Penguji 1 | Katalog & detail produk | Berhasil menampilkan produk dan detail dari Supabase | - |
| 2 | Penguji 2 | Buat RFQ / broadcast | RFQ berhasil dibuat dan masuk ke daftar penawaran | Tambah validasi input qty |
| 3 | Penguji 3 | Bandingkan penawaran & pilih | Penawaran tampil, bisa pilih dan lanjut ke PO | Perjelas label termin/ongkir |
| 4 | Penguji 4 | Konfirmasi PO | Halaman PO menampilkan data dari quote terpilih | - |
| 5 | Mahendra (pengembang) | Panel supplier (daftar & produk) | 15 dari 15 skenario uji manual lulus: validasi NIB/NPWP, angka negatif, NIB ganda, CRUD produk, dan tampil di katalog | Perlu mode login supplier (akses masih demo) |
| 6 | Otomatis (npm test) | Validasi form supplier & produk | 12 tes lulus | - |

*Catatan: hasil pengujian diisi berdasarkan uji coba langsung.*

## 6. Hal yang Sengaja Belum Dibuat dan Alasannya

| Fitur | Alasan Belum Dibuat |
|---|---|
| Login/Auth & role buyer-supplier | Fokus MVP pada alur RFQ→PO; mode demo 1 akun |
| Pembayaran otomatis / gateway | Transaksi & termin masih simulasi |
| Input penawaran oleh supplier (UI) | Penawaran demo berasal dari seed data |
| Notifikasi realtime | Belum terhubung layanan notifikasi |
| RLS produksi per user | RLS demo (`anon`) untuk kemudahan uji; perlu diperketat saat Auth aktif |
| Deploy online | Pengujian dilakukan lokal; deploy butuh konfigurasi env/hosting |

## 7. Tautan Papan Kerja

https://trello.com/b/wLMobmqT/%F0%9F%9A%80-proyek-kelompok-technopreneurship

## 8. Dokumentasi Alur Utama MVP

### 1. Beranda / Dashboard Buyer
Ringkasan plafon tempo tersedia (terhitung otomatis dari PO aktif), tombol cepat ke Buat RFQ/Katalog/Riwayat PO, dan daftar RFQ dengan filter status (`Semua`, `Aktif`, `Selesai`).

![Beranda](docs/screenshots/01-beranda.png)

### 2. Katalog Produk
Daftar stok bahan baku dari supplier terverifikasi lengkap dengan harga akun privat, pencarian langsung, filter ketersediaan stok, dan pengurutan (`Termurah`, `Termahal`, `Lead tercepat`, `Stok terbanyak`).

![Katalog](docs/screenshots/02-katalog.png)

### 3. Detail Produk
Informasi stok gudang, status verifikasi supplier (NIB & NPWP), simulasi cepat subtotal berdasarkan jumlah pesanan, serta spesifikasi MOQ, lead time, dan termin.

![Detail Produk](docs/screenshots/06-detail-produk.png)

### 4. Buat RFQ
Alur 3 langkah untuk menentukan jumlah kebutuhan (dengan tombol tambah cepat), kota kirim, batas kirim, dan termin pembayaran sebelum dibroadcast ke seluruh supplier terverifikasi secara tertutup (*sealed bid*).

![Buat RFQ](docs/screenshots/03-buat-rfq.png)

### 5. Bandingkan Penawaran (TCO)
Perbandingan penawaran supplier berdasarkan Total Cost of Ownership (harga barang, ongkir, termin, dan lead time), badge **TERBAIK**, serta pemilihan pemenang untuk menerbitkan draft PO otomatis.

![Bandingkan Penawaran](docs/screenshots/04-penawaran.png)

### 6. Riwayat Order & PO
Rekap seluruh Purchase Order beserta total nilai pesanan dan filter status (`Semua`, `Draft`, `Dikonfirmasi`).

![Riwayat Order & PO](docs/screenshots/07-riwayat-order.png)

### 7. Konfirmasi PO
Rincian lengkap Purchase Order (subtotal barang, ongkir, biaya termin, total dibayar), salin nomor rekening supplier, progres alur dokumen, tombol cetak ringkasan PO, dan konfirmasi penerbitan PO.

![Konfirmasi PO](docs/screenshots/05-po.png)

### 8. Panel & Masuk Supplier (Mode Demo)
Akses cepat supplier menggunakan NIB (termasuk daftar pilih cepat akun terdaftar pada mode demo) untuk mengelola katalog harga akun dan membalas undangan RFQ.

![Masuk Supplier](docs/screenshots/08-masuk-supplier.png)

---
**Pasok Prima – RFQ & pemesanan stok B2B yang transparan.**
