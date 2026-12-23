-- Pasok Prima: revisi validasi panel supplier
-- Jalankan di Supabase SQL Editor SETELAH 0001_init.sql dan supplier_produk.sql.
-- Aman dijalankan ulang. Jika gagal karena data lama melanggar aturan, perbaiki/hapus baris itu dulu.

alter table public.supplier_produk drop constraint if exists supplier_produk_harga_chk;
alter table public.supplier_produk add constraint supplier_produk_harga_chk check (harga > 0);

alter table public.supplier_produk drop constraint if exists supplier_produk_stok_chk;
alter table public.supplier_produk add constraint supplier_produk_stok_chk check (stok >= 0);

alter table public.supplier_produk drop constraint if exists supplier_produk_moq_chk;
alter table public.supplier_produk add constraint supplier_produk_moq_chk check (moq >= 0);

alter table public.supplier_produk drop constraint if exists supplier_produk_lead_chk;
alter table public.supplier_produk add constraint supplier_produk_lead_chk check (lead_hari >= 0);

alter table public.supplier_produk drop constraint if exists supplier_produk_termin_chk;
alter table public.supplier_produk add constraint supplier_produk_termin_chk check (termin_hari >= 0);

-- NIB supplier harus unik (cegah pendaftaran ganda)
create unique index if not exists suppliers_nib_uidx on public.suppliers (nib);
