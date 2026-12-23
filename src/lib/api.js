import { supabase } from "./supabase";
import { digits, numOrDefault } from "./validate";

export const rupiah = (n) => "Rp" + Number(n || 0).toLocaleString("id-ID");
export const angka = (n) => Number(n || 0).toLocaleString("id-ID");
export const terminLabel = (d) => (Number(d) === 0 ? "Tunai" : `${Number(d) || 0} hari`);

const SKEY = "Pasok Prima.supplier_id";
export const getSupplierId = () => {
  try {
    return localStorage.getItem(SKEY) || "";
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
  } catch {
    /* ignore */
  }
};

/** Katalog publik: semua produk dari supplier terverifikasi. */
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
    satuan: form.satuan.trim() || "kg",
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
    // filter supplier_id agar tidak bisa mengubah produk supplier lain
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
  if (supplierId) q = q.eq("supplier_id", supplierId); // filter pemilik bila ID supplier diberikan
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
