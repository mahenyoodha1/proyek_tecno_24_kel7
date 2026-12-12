-- supabase/migrations/0002_rfqs_termin.sql
-- Kolom termin pembayaran untuk RFQ. Dipakai BuatRfq.jsx (insert) dan BandingkanPenawaran.jsx (select).
-- Aman dijalankan ulang.

alter table public.rfqs add column if not exists termin_hari integer;

-- Minta PostgREST (API Supabase) membaca ulang skema supaya kolom baru langsung dikenali
notify pgrst, 'reload schema';
