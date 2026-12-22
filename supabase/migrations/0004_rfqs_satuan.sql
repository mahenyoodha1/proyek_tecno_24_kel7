-- Satuan RFQ: kg atau kL (kiloliter). Aman dijalankan ulang.
-- Catatan: kolom qty_kg, harga_per_kg, dan moq_kg tetap dipakai; nilainya mengikuti satuan RFQ.
alter table public.rfqs add column if not exists satuan text not null default 'kg';
alter table public.rfqs drop constraint if exists rfqs_satuan_chk;
alter table public.rfqs add constraint rfqs_satuan_chk check (satuan in ('kg', 'kL'));
notify pgrst, 'reload schema';
