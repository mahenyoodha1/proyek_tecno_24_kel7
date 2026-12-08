// Validasi & normalisasi panel supplier (fungsi murni, mudah diuji).

export const digits = (v) => String(v ?? "").replace(/\D/g, "");

const THOUSANDS = /^\d{1,3}(\.\d{3})+$/; // contoh: 14.200 (mudah salah terbaca 14,2)
const toNum = (v) => (String(v ?? "").trim() === "" ? null : Number(String(v).trim()));

/** Nilai bawaan produk, sama dengan default di supplier_produk.sql. */
export const PRODUK_DEFAULT = { moq: 100, lead_hari: 3, termin_hari: 30, stok: 0 };

/** Angka dari form; kolom kosong memakai nilai bawaan (0 tetap 0). */
export function numOrDefault(form, key) {
  const n = toNum(form[key]);
  return n === null ? PRODUK_DEFAULT[key] : n;
}

/** Kembalikan objek error per kolom; kosong = valid. */
export function validateSupplier(form) {
  const e = {};
  const nama = String(form.nama ?? "").trim();
  if (!nama) e.nama = "Nama perusahaan wajib diisi.";
  else if (nama.length < 3) e.nama = "Nama perusahaan minimal 3 karakter.";

  const nib = digits(form.nib);
  if (!nib) e.nib = "NIB wajib diisi.";
  else if (nib.length !== 13) e.nib = "NIB harus 13 digit angka.";

  const npwp = digits(form.npwp);
  if (!npwp) e.npwp = "NPWP wajib diisi.";
  else if (npwp.length !== 15 && npwp.length !== 16) e.npwp = "NPWP harus 15 atau 16 digit angka.";

  const rekRaw = String(form.rekening ?? "").trim();
  const rek = digits(rekRaw);
  if (!rekRaw) e.rekening = "Rekening bank wajib diisi.";
  else if (rek.length < 8 || rek.length > 16) e.rekening = "Nomor rekening harus 8-16 digit angka.";
  return e;
}

export function validateProduk(form) {
  const e = {};
  if (!String(form.nama ?? "").trim()) e.nama = "Nama produk wajib diisi.";
  if (!String(form.satuan ?? "").trim()) e.satuan = "Satuan wajib diisi.";

  const checkNum = (key, label, { integer = false } = {}) => {
    const raw = String(form[key] ?? "").trim();
    if (THOUSANDS.test(raw)) return `${label}: tulis angka tanpa titik ribuan (contoh 14200).`;
    const n = toNum(form[key]);
    if (n === null) return null;
    if (Number.isNaN(n)) return `${label} harus berupa angka.`;
    if (n < 0) return `${label} tidak boleh negatif.`;
    if (integer && !Number.isInteger(n)) return `${label} harus bilangan bulat.`;
    return null;
  };

  if (String(form.harga ?? "").trim() === "") e.harga = "Harga wajib diisi.";
  else {
    const msg = checkNum("harga", "Harga");
    if (msg) e.harga = msg;
    else if (!(Number(form.harga) > 0)) e.harga = "Harga harus lebih dari 0.";
  }
  for (const [key, label, integer] of [
    ["moq", "MOQ", false],
    ["stok", "Stok", false],
    ["lead_hari", "Lead kirim", true],
    ["termin_hari", "Termin", true],
  ]) {
    const msg = checkNum(key, label, { integer });
    if (msg) e[key] = msg;
  }
  return e;
}
