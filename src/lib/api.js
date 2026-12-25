import { supabase } from "./supabase";
import { digits, numOrDefault, hitungTotal, rfqLewatBatas, normSatuan } from "./validate";

export const rupiah = (n) => "Rp" + Math.round(Number(n || 0)).toLocaleString("id-ID");
export const angka = (n) => Number(n || 0).toLocaleString("id-ID");
export const terminLabel = (d) => (Number(d) === 0 ? "Tunai" : `${Number(d) || 0} hari`);

const SKEY = "Pasok Prima.supplier_id";
const LEGACY_SKEY = "stokbid.supplier_id";

export const getSupplierId = () => {
  try {
    return localStorage.getItem(SKEY) || localStorage.getItem(LEGACY_SKEY) || "";
  } catch {
    return "";
  }
};
export const setSupplierId = (id) => {
  try {
    localStorage.setItem(SKEY, id);
  } catch {
    /* ignore */
  }
};
export const clearSupplierId = () => {
  try {
    localStorage.removeItem(SKEY);
    localStorage.removeItem(LEGACY_SKEY);
  } catch {
    /* ignore */
  }
};

/** Katalog akun buyer: semua produk dari supplier terverifikasi. */
export async function listProduk() {
  if (!supabase) return { data: [], error: null };
  const { data, error } = await supabase
    .from("supplier_produk")
    .select(
      "id, nama, grade, satuan, harga, moq, lead_hari, termin_hari, stok, kemasan, lokasi, catatan, supplier_id, suppliers!inner(nama, status_verifikasi)"
    )
    .eq("suppliers.status_verifikasi", "terverifikasi")
    .order("harga", { ascending: true });
  return { data: data || [], error };
}

export async function getProduk(id) {
  if (!supabase || !id) return { data: null, error: null };
  const { data, error } = await supabase
    .from("supplier_produk")
    .select("*, suppliers(nama, status_verifikasi, nib, npwp)")
    .eq("id", id)
    .maybeSingle();
  return { data, error };
}

export async function listProdukSupplier(supplierId) {
  if (!supabase || !supplierId) return { data: [], error: null };
  const { data, error } = await supabase
    .from("supplier_produk")
    .select("*")
    .eq("supplier_id", supplierId)
    .order("created_at", { ascending: false });
  return { data: data || [], error };
}

export async function getSupplier(id) {
  if (!supabase || !id) return { data: null, error: null };
  const { data, error } = await supabase.from("suppliers").select("*").eq("id", id).maybeSingle();
  return { data, error };
}

/** Daftar supplier terdaftar (untuk pilihan cepat di halaman Masuk mode demo). */
export async function listSuppliersDemo() {
  if (!supabase) return { data: [], error: null };
  const { data, error } = await supabase
    .from("suppliers")
    .select("id, nama, nib, status_verifikasi")
    .order("created_at", { ascending: false })
    .limit(12);
  return { data: data || [], error };
}

/** Daftar semua PO terbaru (untuk halaman Order & ringkasan Dashboard). */
export async function listPurchaseOrders() {
  if (!supabase) return { data: [], error: null };
  const { data, error } = await supabase
    .from("purchase_orders")
    .select(
      "id, nomor_po, status, approval_level, created_at, quote_id, " +
        "quotes(id, harga_per_kg, termin_hari, lead_hari, moq_kg, ongkir, total, status, suppliers(nama, nib, rekening, status_verifikasi)), " +
        "rfqs(id, produk, qty_kg, satuan, kota_kirim)"
    )
    .order("created_at", { ascending: false })
    .limit(30);
  return { data: data || [], error };
}

/** #1 — daftar supplier; auto terverifikasi (mode demo). NIB disimpan sebagai angka saja dan harus unik. */
export async function createSupplier(form) {
  if (!supabase) return { data: null, error: { message: "Supabase belum dikonfigurasi (.env)." } };
  const nib = digits(form.nib);
  const { data: dup, error: e0 } = await supabase.from("suppliers").select("id").eq("nib", nib).limit(1);
  if (e0) return { data: null, error: e0 };
  if (dup && dup.length) return { data: null, error: { message: "NIB sudah terdaftar." } };
  const { data, error } = await supabase
    .from("suppliers")
    .insert({
      nama: form.nama.trim(),
      nib,
      npwp: form.npwp.trim(),
      rekening: form.rekening.trim(),
      status_verifikasi: "terverifikasi",
    })
    .select("*")
    .single();
  if (error?.code === "23505") return { data: null, error: { message: "NIB sudah terdaftar." } };
  return { data, error };
}

/** Simpan produk. Kolom angka kosong memakai default yang sama dengan database. */
export async function saveProduk(form, id) {
  if (!supabase) return { data: null, error: { message: "Supabase belum dikonfigurasi (.env)." } };
  const row = {
    supplier_id: form.supplier_id,
    nama: form.nama.trim(),
    grade: form.grade.trim() || null,
    satuan: normSatuan(form.satuan) || "kg",
    harga: Number(form.harga),
    moq: numOrDefault(form, "moq"),
    lead_hari: numOrDefault(form, "lead_hari"),
    termin_hari: numOrDefault(form, "termin_hari"),
    stok: numOrDefault(form, "stok"),
    kemasan: form.kemasan.trim() || null,
    lokasi: form.lokasi.trim() || null,
    catatan: form.catatan.trim() || null,
  };
  if (id) {
    const { data, error } = await supabase
      .from("supplier_produk")
      .update(row)
      .eq("id", id)
      .eq("supplier_id", form.supplier_id)
      .select("*")
      .single();
    return { data, error };
  }
  const { data, error } = await supabase.from("supplier_produk").insert(row).select("*").single();
  return { data, error };
}

export async function deleteProduk(id, supplierId) {
  if (!supabase) return { error: { message: "Supabase belum dikonfigurasi (.env)." } };
  let q = supabase.from("supplier_produk").delete().eq("id", id);
  if (supplierId) q = q.eq("supplier_id", supplierId);
  const { error } = await q;
  return { error };
}

export async function listSupplierTerverifikasi() {
  if (!supabase) return { data: [], error: null };
  const { data, error } = await supabase
    .from("suppliers")
    .select("id, nama, status_verifikasi")
    .eq("status_verifikasi", "terverifikasi")
    .order("nama");
  return { data: data || [], error };
}

export async function countSupplierTerverifikasi() {
  if (!supabase) return 0;
  const { count } = await supabase
    .from("suppliers")
    .select("id", { count: "exact", head: true })
    .eq("status_verifikasi", "terverifikasi");
  return count || 0;
}

// ---------- Masuk supplier (mode demo: cukup NIB, tanpa kata sandi) ----------
export async function loginSupplierByNib(input) {
  if (!supabase) return { data: null, error: { message: "Supabase belum dikonfigurasi (.env)." } };
  const raw = String(input ?? "").trim();
  const kandidat = [...new Set([raw, digits(raw)].filter(Boolean))];
  if (!kandidat.length) return { data: null, error: { message: "NIB wajib diisi." } };
  const { data, error } = await supabase.from("suppliers").select("id, nama, status_verifikasi").in("nib", kandidat).limit(1);
  if (error) return { data: null, error };
  if (!data || !data.length) {
    return { data: null, error: { message: "NIB tidak ditemukan. Periksa lagi, atau daftar sebagai supplier baru." } };
  }
  return { data: data[0], error: null };
}

// ---------- Permintaan penawaran (RFQ) untuk supplier ----------

/** Daftar RFQ yang mengundang supplier ini, lengkap dengan penawaran miliknya (bila ada). */
export async function listRfqMasuk(supplierId) {
  if (!supabase || !supplierId) return { data: [], error: null };
  const { data: inv, error } = await supabase
    .from("rfq_invites")
    .select("id, rfq_id, created_at, rfqs(id, buyer_name, produk, qty_kg, satuan, kota_kirim, deadline, status, created_at)")
    .eq("supplier_id", supplierId)
    .order("created_at", { ascending: false });
  if (error) return { data: [], error };
  const rows = (inv || []).filter((i) => i.rfqs);
  if (!rows.length) return { data: [], error: null };
  const { data: qs, error: e2 } = await supabase
    .from("quotes")
    .select("id, rfq_id, total, status")
    .eq("supplier_id", supplierId)
    .in("rfq_id", rows.map((r) => r.rfq_id));
  if (e2) return { data: [], error: e2 };
  const perRfq = new Map((qs || []).map((q) => [q.rfq_id, q]));
  return { data: rows.map((r) => ({ ...r, quote: perRfq.get(r.rfq_id) || null })), error: null };
}

/** Detail satu RFQ untuk supplier: cek undangan, ambil penawaran sendiri, dan saran isian dari produknya. */
export async function getRfqUntukSupplier(rfqId, supplierId) {
  if (!supabase) return { data: null, error: { message: "Supabase belum dikonfigurasi (.env)." } };
  if (!rfqId || !supplierId) return { data: null, error: null };
  const { data: inv, error: e0 } = await supabase
    .from("rfq_invites")
    .select("id")
    .eq("rfq_id", rfqId)
    .eq("supplier_id", supplierId)
    .maybeSingle();
  if (e0) return { data: null, error: e0 };
  if (!inv) return { data: { diundang: false }, error: null };
  const { data: rfq, error: e1 } = await supabase
    .from("rfqs")
    .select("id, buyer_name, produk, qty_kg, satuan, kota_kirim, deadline, status, termin_hari")
    .eq("id", rfqId)
    .maybeSingle();
  if (e1) return { data: null, error: e1 };
  if (!rfq) return { data: { diundang: false }, error: null };
  const { data: quote, error: e2 } = await supabase
    .from("quotes")
    .select("*")
    .eq("rfq_id", rfqId)
    .eq("supplier_id", supplierId)
    .maybeSingle();
  if (e2) return { data: null, error: e2 };

  let produk = null;
  if (!quote) {
    const pola = String(rfq.produk).replace(/[%_\\]/g, "\\$&");
    const { data: p } = await supabase
      .from("supplier_produk")
      .select("harga, satuan, moq, lead_hari, termin_hari")
      .eq("supplier_id", supplierId)
      .ilike("nama", pola)
      .limit(1);
    if (p && p[0] && normSatuan(p[0].satuan || "kg") === rfq.satuan) produk = p[0];
  }
  return { data: { diundang: true, rfq, quote, produk }, error: null };
}

/** Simpan penawaran baru atau perbarui yang lama (hanya selama masih berstatus "masuk"). */
export async function saveQuote({ rfq, supplierId, form, existingId }) {
  if (!supabase) return { data: null, error: { message: "Supabase belum dikonfigurasi (.env)." } };
  const { data: cur, error: e0 } = await supabase.from("rfqs").select("status, deadline").eq("id", rfq.id).maybeSingle();
  if (e0) return { data: null, error: e0 };
  if (!cur || cur.status === "selesai" || rfqLewatBatas(cur.deadline)) {
    return { data: null, error: { message: "RFQ sudah ditutup atau batas penawaran sudah lewat." } };
  }
  const row = {
    harga_per_kg: Number(form.harga_per_kg),
    termin_hari: Number(form.termin_hari),
    lead_hari: Number(form.lead_hari),
    moq_kg: Number(form.moq_kg),
    ongkir: String(form.ongkir ?? "").trim() === "" ? 0 : Number(form.ongkir),
    catatan: String(form.catatan ?? "").trim() || null,
    total: hitungTotal(form, rfq.qty_kg),
  };
  if (existingId) {
    const { data, error } = await supabase
      .from("quotes")
      .update(row)
      .eq("id", existingId)
      .eq("supplier_id", supplierId)
      .eq("status", "masuk")
      .select("*")
      .maybeSingle();
    if (!error && !data) {
      return { data: null, error: { message: "Penawaran tidak bisa diubah (sudah dipilih atau ditolak buyer)." } };
    }
    return { data, error };
  }
  const { data, error } = await supabase
    .from("quotes")
    .insert({ ...row, rfq_id: rfq.id, supplier_id: supplierId, status: "masuk" })
    .select("*")
    .single();
  if (error?.code === "23505") {
    return { data: null, error: { message: "Anda sudah mengirim penawaran untuk RFQ ini. Muat ulang halaman untuk mengubahnya." } };
  }
  return { data, error };
}
