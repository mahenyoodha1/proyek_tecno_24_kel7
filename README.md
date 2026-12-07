# StokBid

StokBid merupakan platform B2B berbasis web untuk pemesanan stok antar perusahaan. Buyer dapat membuat RFQ (Request for Quotation), membandingkan penawaran supplier secara transparan (harga, termin, lead time, ongkir), lalu mengonfirmasi Purchase Order (PO). Supplier terverifikasi dapat mengelola katalog produk dan merespons permintaan.

## 1. Nama Produk dan Anggota Tim

**Nama Produk:** StokBid

**Kelompok 7 KPT – Teknik Informatika 5A**

| No. | Nama Anggota | NPM |
|---|---|---|
| 1 | Mahendra Yudha Saputra | 24.0504.0028 |
| 2 | Dita Silviana Umi Damayana | 24.0504.0029 |
| 3 | Rafi Miftah Fauzan | 24.0504.0051 |

## 2. Bentuk MVP dan Alasan Pemilihan

MVP StokBid dikembangkan sebagai aplikasi web (React + Vite) dengan backend Supabase (PostgreSQL + REST API). Bentuk web dipilih agar dapat diakses lewat browser tanpa instalasi tambahan dan mudah diuji bersama.

Fokus MVP: alur RFQ-first (broadcast RFQ ke supplier terverifikasi → bandingkan penawaran/TCO → pilih → konfirmasi PO). Harga bersifat privat per akun (bukan harga publik).

## 3. Cara Menjalankan MVP (Lokal)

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
5. Jalankan aplikasi:
   ```bash
   npm run dev
   ```
6. Buka alamat yang ditampilkan Vite di browser (default `http://localhost:5173`).

**Link Repository:** https://github.com/mahenyoodha1/proyek_tecno_24_kel7

**Link MVP:** Belum dipublikasikan secara online. Aplikasi dijalankan secara lokal untuk pengujian.

## 4. Definition of Done (DoD) Tim

MVP StokBid dinyatakan selesai apabila:
- Buyer dapat melihat katalog produk dari supplier terverifikasi.
- Buyer dapat membuat RFQ dan mengirimnya (broadcast) ke supplier.
- Buyer dapat membandingkan penawaran (harga/kg, total, termin, lead time, ongkir) dan memilih pemenang.
- Sistem membuat draft PO dari penawaran terpilih dan menampilkan halaman konfirmasi PO.
- Supplier dapat mendaftar (mode demo auto-verifikasi) dan mengelola produk.
- Fitur utama dapat dicoba melalui browser.
- Dokumentasi aplikasi tersedia.

## 5. Catatan Uji Pengguna

| No. | Pengguna | Fitur yang Diuji | Hasil Pengujian | Masukan |
|---|---|---|---|---|
| 1 | Penguji 1 | Katalog & detail produk | | |
| 2 | Penguji 2 | Buat RFQ / broadcast | | |
| 3 | Penguji 3 | Bandingkan penawaran & pilih | | |
| 4 | Penguji 4 | Konfirmasi PO | | |
| 5 | Penguji 5 | Panel supplier (daftar & produk) | | |

*Catatan: hasil pengujian diisi berdasarkan uji coba langsung.*

## 6. Hal yang Sengaja Belum Dibuat dan Alasannya

| Fitur | Alasan Belum Dibuat |
|---|---|
| Login/Auth & role buyer-supplier | Fokus MVP pada alur RFQ→PO; mode demo 1 akun |
| Pembayaran otomatis / gateway | Transaksi & termin masih simulasi |
| Input penawaran oleh supplier (UI) | Penawaran demo berasal dari seed data |
| Notifikasi realtime | Belum terhubung layanan notifikasi |
| RLS produksi per user | RLS demo (`anon`) untuk kemudahan uji; perlu diperketat saat Auth aktif |

## 7. Tautan Papan Kerja

https://trello.com/b/wLMobmqT/%F0%9F%9A%80-proyek-kelompok-technopreneurship

## 8. Dokumentasi Alur Utama MVP

### 1. Beranda / Dashboard Buyer
![Beranda](docs/screenshots/01-beranda.png)

### 2. Katalog Produk
![Katalog](docs/screenshots/02-katalog.png)

### 3. Buat RFQ
![Buat RFQ](docs/screenshots/03-buat-rfq.png)

### 4. Bandingkan Penawaran
![Bandingkan Penawaran](docs/screenshots/04-penawaran.png)

### 5. Konfirmasi PO
![Konfirmasi PO](docs/screenshots/05-po.png)

---
**StokBid – RFQ & pemesanan stok B2B yang transparan.**
