# TaniLangsung (MVP, React + Node.js)

Aplikasi clickable dari wireframe hi-fi TaniLangsung.

- `client/`: React 18 + Vite + React Router (tampilan mobile 390px)
- `server/`: Node.js + Express (API contoh, data in-memory)

## Menjalankan
Butuh Node.js 18 atau lebih baru.

```bash
npm run install:all
npm run dev
```

Buka http://localhost:5173 (API di http://localhost:4000).
Kode OTP demo ditampilkan di layar masuk dan di terminal server.

## Alur yang berfungsi
Masuk (OTP + profil singkat) -> Beranda (harga dari API) -> Jual Panen (foto, komoditas, berat, harga, simpan ke API) -> Katalog (cari, filter, tawar via WhatsApp) -> Beli Bareng (kuota dan progress diperbarui di server).

## Catatan
- Data hilang saat server restart. Untuk produksi ganti dengan database (PostgreSQL/MongoDB).
- OTP masih demo: server mengembalikan kode ke klien. Produksi: kirim lewat penyedia WhatsApp/SMS dan jangan kembalikan kode.
- Tombol "Chat" di katalog masih placeholder. Harga grosir Beli Bareng masih `[Rp harga]`: isi `pricePerUnit` di `server/index.js`.
- Tab "Harga" di hi-fi diganti "Katalog", karena layar katalog di hi-fi sebelumnya memakai tab itu. Papan harga ada di Beranda.
