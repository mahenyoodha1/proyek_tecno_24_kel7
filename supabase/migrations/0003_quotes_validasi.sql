-- supabase/migrations/0003_quotes_validasi.sql
-- Aturan data untuk penawaran supplier (dipakai form KirimPenawaran).
-- Jalankan di Supabase SQL Editor setelah 0001 dan 0002. Aman dijalankan ulang.
-- Bila gagal karena data lama melanggar aturan, perbaiki baris itu dulu.

alter table public.quotes drop constraint if exists quotes_harga_chk;
alter table public.quotes add constraint quotes_harga_chk check (harga_per_kg > 0);

alter table public.quotes drop constraint if exists quotes_termin_chk;
alter table public.quotes add constraint quotes_termin_chk check (termin_hari >= 0);

alter table public.quotes drop constraint if exists quotes_lead_chk;
alter table public.quotes add constraint quotes_lead_chk check (lead_hari >= 0);

alter table public.quotes drop constraint if exists quotes_moq_chk;
alter table public.quotes add constraint quotes_moq_chk check (moq_kg >= 0);

alter table public.quotes drop constraint if exists quotes_ongkir_chk;
alter table public.quotes add constraint quotes_ongkir_chk check (ongkir is null or ongkir >= 0);

alter table public.quotes drop constraint if exists quotes_total_chk;
alter table public.quotes add constraint quotes_total_chk check (total > 0);
