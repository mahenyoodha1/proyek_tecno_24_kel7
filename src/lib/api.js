import { supabase } from "./supabase";

export const rupiah = (n) => "Rp" + Number(n || 0).toLocaleString("id-ID");
export const angka = (n) => Number(n || 0).toLocaleString("id-ID");
export const terminLabel = (d) => (Number(d) === 0 ? "Tunai" : `${Number(d) || 0} hari`);

const SKEY = "stokbid.supplier_id";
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

/** #1 — daftar supplier; auto terverifikasi (mode demo). */
export async function createSupplier(form) {
  if (!supabase) return { data: null, error: { message: "Supabase belum dikonfigurasi (.env)." } };
  const { data, error } = await supabase
    .from("suppliers")
    .insert({
      nama: form.nama.trim(),
      nib: form.nib.trim(),
      npwp: form.npwp.trim(),
      rekening: form.rekening.trim(),
      status_verifikasi: "terverifikasi",
    })
    .select("*")
    .single();
  return { data, error };
}

export async function saveProduk(form, id) {
  if (!supabase) return { data: null, error: { message: "Supabase belum dikonfigurasi (.env)." } };
  const row = {
    supplier_id: form.supplier_id,
    nama: form.nama.trim(),
    grade: form.grade.trim() || null,
    satuan: form.satuan.trim() || "kg",
    harga: Number(form.harga) || 0,
    moq: Number(form.moq) || 0,
    lead_hari: Number(form.lead_hari) || 0,
    termin_hari: Number(form.termin_hari) || 0,
    stok: Number(form.stok) || 0,
    kemasan: form.kemasan.trim() || null,
    lokasi: form.lokasi.trim() || null,
    catatan: form.catatan.trim() || null,
  };
  if (id) {
    const { data, error } = await supabase.from("supplier_produk").update(row).eq("id", id).select("*").single();
    return { data, error };
  }
  const { data, error } = await supabase.from("supplier_produk").insert(row).select("*").single();
  return { data, error };
}

export async function deleteProduk(id) {
  if (!supabase) return { error: { message: "Supabase belum dikonfigurasi (.env)." } };
  const { error } = await supabase.from("supplier_produk").delete().eq("id", id);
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
