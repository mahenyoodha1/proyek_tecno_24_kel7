-- supabase/migrations/0001_init.sql
-- Minimal MVP schema (auth & role ditunda; skip login dulu, 1 akun saja)

-- 1) Suppliers: master data supplier (bukan user; abaikan owner_id nanti pas auth aktif)
create table suppliers (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  nib text,
  npwp text,
  rekening text,
  status_verifikasi text default 'pending', -- pending | terverifikasi
  created_at timestamptz default now()
);

-- 2) RFQ: permintaan beli dari buyer
create table rfqs (
  id uuid primary key default gen_random_uuid(),
  buyer_name text not null default 'PT Sinar Jaya',
  produk text not null,
  qty_kg numeric not null,
  kota_kirim text not null,
  deadline date,
  status text default 'draft', -- draft | terkirim | selesai
  created_at timestamptz default now()
);

-- 3) RFQ invites: broadcast RFQ ke >=3 supplier
create table rfq_invites (
  id uuid primary key default gen_random_uuid(),
  rfq_id uuid not null references rfqs(id) on delete cascade,
  supplier_id uuid not null references suppliers(id) on delete cascade,
  created_at timestamptz default now(),
  unique(rfq_id, supplier_id)
);

-- 4) Quotes: penawaran dari supplier (sealed, tak saling lihat)
create table quotes (
  id uuid primary key default gen_random_uuid(),
  rfq_id uuid not null references rfqs(id) on delete cascade,
  supplier_id uuid not null references suppliers(id) on delete cascade,
  harga_per_kg numeric not null,
  termin_hari integer not null,
  lead_hari integer not null,
  moq_kg numeric not null,
  ongkir numeric default 0,
  total numeric not null, -- harga_per_kg * qty_kg + ongkir
  catatan text,
  status text default 'masuk', -- masuk | dipilih | ditolak
  created_at timestamptz default now(),
  unique(rfq_id, supplier_id)
);

-- 5) Purchase Orders
create table purchase_orders (
  id uuid primary key default gen_random_uuid(),
  rfq_id uuid not null references rfqs(id) on delete cascade,
  quote_id uuid not null references quotes(id) on delete cascade,
  nomor_po text not null,
  status text default 'draft', -- draft | dikirim | disetujui
  approval_level integer default 1, -- sederhana: level approval
  created_at timestamptz default now(),
  unique(rfq_id, quote_id)
);

create or replace function set_po_number() returns trigger as $$
begin
  if new.nomor_po is null or new.nomor_po = '' then
    new.nomor_po := 'PO-' || to_char(now(),'YYYYMMDD') || '-' || upper(substr(replace(new.id::text,'-',''),1,6));
  end if;
  return new;
end; $$ language plpgsql;

create trigger trg_set_po_number before insert on purchase_orders for each row execute function set_po_number();

-- Row Level Security: enable untuk semua tabel (2a: demo, anon boleh read/write)
alter table suppliers enable row level security;
alter table rfqs enable row level security;
alter table rfq_invites enable row level security;
alter table quotes enable row level security;
alter table purchase_orders enable row level security;

-- Policies: anon role (browser) boleh read & write semua tabel — mode demo, perketatkan saat login aktif
create policy anon_all_suppliers on suppliers for all to anon using (true) with check (true);
create policy anon_all_rfqs on rfqs for all to anon using (true) with check (true);
create policy anon_all_rfq_invites on rfq_invites for all to anon using (true) with check (true);
create policy anon_all_quotes on quotes for all to anon using (true) with check (true);
create policy anon_all_purchase_orders on purchase_orders for all to anon using (true) with check (true);

-- Grants untuk anon (wajib; RLS policy saja tidak cukup)
grant usage on schema public to anon;
grant select, insert, update, delete on public.suppliers to anon;
grant select, insert, update, delete on public.rfqs to anon;
grant select, insert, update, delete on public.rfq_invites to anon;
grant select, insert, update, delete on public.quotes to anon;
grant select, insert, update, delete on public.purchase_orders to anon;

-- Seed dummy: 3 supplier + 1 RFQ + 3 quotes (untuk coba broadcast/TCO)
insert into suppliers (nama, nib, npwp, rekening, status_verifikasi) values
  ('Supplier A', '12345678-A', '11.222.333.4-123.000', '1234-5678-9012', 'terverifikasi'),
  ('Supplier B', '87654321-B', '99.888.777.6-543.000', '9876-5432-1098', 'terverifikasi'),
  ('Supplier C', '11223344-C', '55.666.777.8-321.000', '1122-3344-5566', 'pending')
;

insert into rfqs (buyer_name, produk, qty_kg, kota_kirim, deadline, status) values
  ('PT Sinar Jaya', 'Gula Pasir Premium', 500, 'Magelang', '2025-12-12', 'terkirim')
;

insert into rfq_invites (rfq_id, supplier_id)
select rfqs.id, suppliers.id
from rfqs, suppliers
where rfqs.produk = 'Gula Pasir Premium'
limit 3;

insert into quotes (rfq_id, supplier_id, harga_per_kg, termin_hari, lead_hari, moq_kg, ongkir, total, catatan, status)
select
  rfqs.id,
  suppliers.id,
  q.harga_per_kg,
  q.termin_hari,
  q.lead_hari,
  q.moq_kg,
  q.ongkir,
  round(q.harga_per_kg * rfqs.qty_kg + q.ongkir, 2),
  q.catatan,
  q.status
from rfqs
cross join suppliers
cross join (
  values
    ('Supplier A', 14200, 30, 3, 100, 0, null::text, 'masuk'),
    ('Supplier B', 13900, 14, 5, 500, 150000, null::text, 'dipilih'),
    ('Supplier C', 14500, 45, 2, 200, 0, null::text, 'masuk')
) as q(nama_supplier, harga_per_kg, termin_hari, lead_hari, moq_kg, ongkir, catatan, status)
where rfqs.produk = 'Gula Pasir Premium'
  and suppliers.nama = q.nama_supplier;

-- Purchase order dari quote Supplier B
insert into purchase_orders (rfq_id, quote_id, status, approval_level)
select rfqs.id, q.id, 'dikirim', 1
from rfqs, quotes q
where rfqs.produk = 'Gula Pasir Premium'
  and q.status = 'dipilih';
