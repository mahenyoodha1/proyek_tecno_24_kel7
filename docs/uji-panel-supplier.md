# Skenario Uji Panel Supplier

Isi kolom **Hasil** dan **Masukan** setelah mencoba langsung di browser (`npm run dev`).
Tes otomatis validasi: `npm test`.

| No. | Skenario | Langkah | Hasil yang diharapkan | Hasil | Masukan |
| --- | -------- | ------- | --------------------- | ----- | ------- |
| 1 | Daftar dengan data lengkap | Isi 4 kolom valid, klik Daftar & Verifikasi | Masuk Panel Supplier, status Terverifikasi | | |
| 2 | Daftar dengan kolom kosong | Kosongkan semua kolom, klik Daftar | Kolom bermerah dengan pesan wajib diisi, tidak tersimpan | | |
| 3 | NIB bukan 13 digit | Isi NIB 12 digit | Pesan "NIB harus 13 digit angka" | | |
| 4 | NIB ganda | Daftar dengan NIB yang sudah terdaftar | Pesan "NIB sudah terdaftar" | | |
| 5 | Tambah produk valid | Isi nama dan harga, klik Tambah Produk | Produk muncul di panel dan di katalog buyer | | |
| 6 | Nama kosong / harga 0 | Simpan produk tanpa nama atau harga 0 | Pesan validasi pada kolom terkait | | |
| 7 | Angka negatif | Isi stok -5 | Pesan "Stok tidak boleh negatif" | | |
| 8 | Titik ribuan pada harga | Isi harga 14.200 | Pesan agar menulis tanpa titik ribuan | | |
| 9 | Kolom MOQ dikosongkan | Kosongkan MOQ, simpan | Tersimpan dengan MOQ 100 (sama dengan default database) | | |
| 10 | Edit produk | Ubah harga, simpan | Harga baru tampil di panel dan katalog | | |
| 11 | Hapus produk | Klik hapus, konfirmasi | Produk hilang dari panel dan katalog | | |
| 12 | Batalkan hapus | Klik hapus, batal | Produk tetap ada | | |
| 13 | Ganti akun | Klik Ganti akun, konfirmasi | Kembali ke layar belum ada akun supplier | | |
| 14 | Buka form produk tanpa akun | Buka /supplier/produk/baru tanpa akun | Diarahkan ke /supplier | | |
| 15 | Tanpa .env | Jalankan tanpa kredensial Supabase | Pesan "Supabase belum dikonfigurasi" | | |
