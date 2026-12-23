-- Pasok Prima — #1 Katalog supplier + #2 Harga akun buyer
-- Jalankan di Supabase → SQL Editor → New query → Run

create table if not exists public.supplier_produk (
  id            uuid primary key default gen_random_uuid(),
  supplier_id   uuid not null references public.suppliers(id) on delete cascade,
  nama          text not null,
  grade         text,
  satuan        text not null default 'kg',
  harga         numeric not null default 0,
  moq           numeric not null default 100,
  lead_hari     integer not null default 3,
  termin_hari   integer not null default 30,
  stok          numeric not null default 0,
  kemasan       text,
  lokasi        text,
  catatan       text,
  created_at    timestamptz not null default now()
);

create index if not exists supplier_produk_supplier_idx on public.supplier_produk(supplier_id);

-- Akses demo: RLS aktif + policy permisif untuk anon (prototipe).
-- Produksi: ganti dengan Supabase Auth + policy per supplier_id.
alter table public.supplier_produk enable row level security;
drop policy if exists supplier_produk_demo on public.supplier_produk;
create policy supplier_produk_demo on public.supplier_produk
  for all to anon using (true) with check (true);
grant usage on schema public to anon;
grant select, insert, update, delete on public.supplier_produk to anon;

-- Seed contoh (hanya bila belum ada), pakai supplier terverifikasi yang sudah ada
insert into public.supplier_produk (supplier_id, nama, grade, satuan, harga, moq, lead_hari, termin_hari, stok, kemasan, lokasi)
select s.id, v.nama, v.grade, 'kg', v.harga, v.moq, v.lead_hari, v.termin_hari, v.stok, v.kemasan, v.lokasi
from public.suppliers s
join (
  values
    ('Supplier A', 'Gula Pasir Premium', 'Grade A', 14200::numeric, 100::numeric, 3, 30, 3500::numeric, 'Karung 25 kg', 'Gudang Semarang'),
    ('Supplier A', 'Minyak Goreng Curah', 'Grade B', 15800::numeric, 200::numeric, 4, 14, 1800::numeric, 'Jerigen 20 L', 'Gudang Semarang'),
    ('Supplier B', 'Gula Pasir Premium', 'Grade A', 13900::numeric, 500::numeric, 5, 14, 9000::numeric, 'Karung 50 kg', 'Gudang Kudus'),
    ('Supplier B', 'Tepung Terigu Serbaguna', 'Grade A', 11200::numeric, 300::numeric, 3, 30, 4200::numeric, 'Karung 25 kg', 'Gudang Kudus')
) as v(supplier, nama, grade, harga, moq, lead_hari, termin_hari, stok, kemasan, lokasi) on s.nama = v.supplier
where s.status_verifikasi = 'terverifikasi'
  and not exists (
    select 1 from public.supplier_produk p where p.supplier_id = s.id and p.nama = v.nama
  );
