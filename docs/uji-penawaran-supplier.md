# Skenario Uji: Masuk Supplier dan Penawaran

Isi kolom **Hasil** (Lulus atau Gagal) dan **Masukan** setelah mencoba langsung di browser (`npm run dev`).
Tes otomatis validasi: `npm test`.

Persiapan: jalankan `supabase/migrations/0003_quotes_validasi.sql`, siapkan satu supplier yang sudah terdaftar,
dan satu RFQ baru yang dibuat buyer (Katalog, pilih produk, Minta Penawaran) sehingga supplier itu diundang.

| No. | Skenario | Langkah | Hasil yang diharapkan | Hasil | Masukan |
| --- | -------- | ------- | --------------------- | ----- | ------- |
| 1 | Ganti akun | Di Panel Supplier klik Ganti akun, konfirmasi | Pindah ke halaman Masuk Supplier | | |
| 2 | Masuk dengan NIB benar | Isi NIB supplier terdaftar, klik Masuk | Panel Supplier terbuka dengan akun itu | | |
| 3 | NIB tidak terdaftar | Isi NIB acak, klik Masuk | Pesan "NIB tidak ditemukan" | | |
| 4 | NIB kosong | Kosongkan NIB, klik Masuk | Pesan "NIB wajib diisi" | | |
| 5 | Pindah ke supplier lain | Ganti akun, masuk dengan NIB supplier berbeda | Panel menampilkan data supplier yang berbeda | | |
| 6 | Akses RFQ tanpa masuk | Hapus akun (Ganti akun), buka /supplier/rfq | Muncul ajakan Masuk dengan NIB | | |
| 7 | Daftar permintaan masuk | Masuk sebagai supplier yang diundang, buka Permintaan masuk | RFQ terlihat dengan status Belum menawar | | |
| 8 | Kirim penawaran valid | Buka RFQ, isi harga, termin, lead time, MOQ, klik Kirim | Kembali ke daftar, ada pesan terkirim, status Sudah menawar | | |
| 9 | Total terhitung | Isi harga 14000 untuk RFQ 500 kg, ongkir 100000 | Total penawaran Rp7.100.000 | | |
| 10 | Validasi isian | Kosongkan harga, isi termin -1, MOQ melebihi jumlah RFQ | Pesan error di kolom terkait, tidak tersimpan | | |
| 11 | Titik ribuan | Isi harga 14.000 | Pesan agar menulis tanpa titik ribuan | | |
| 12 | Ubah penawaran | Buka lagi RFQ yang sudah ditawar, ubah harga, klik Perbarui | Harga baru tersimpan, total ikut berubah | | |
| 13 | Muncul di sisi buyer | Buka Beranda buyer, RFQ tadi, halaman Bandingkan | Penawaran supplier tampil di daftar | | |
| 14 | Penawaran dipilih | Buyer memilih penawaran itu | Di sisi supplier status Dipilih buyer dan form terkunci | | |
| 15 | Bukan RFQ milik akun | Buka /supplier/rfq/<id RFQ lain> dengan supplier yang tidak diundang | Pesan RFQ tidak ditemukan untuk akun ini | | |
| 16 | Batas penawaran lewat | Buka RFQ yang batasnya sudah lewat dan belum ditawar | Status Ditutup, tidak bisa mengirim penawaran | | |
