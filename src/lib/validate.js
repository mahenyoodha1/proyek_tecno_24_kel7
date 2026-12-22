// Validasi & normalisasi panel supplier (fungsi murni, mudah diuji).

export const SATUAN = ["kg", "kL"];

/** Samakan huruf besar-kecil, mis. "KL" atau "kl" menjadi "kL". */
export const normSatuan = (v) => {
  const s = String(v ?? "").trim().toLowerCase();
  return SATUAN.find((x) => x.toLowerCase() === s) || s;
};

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
  const satuan = normSatuan(form.satuan);
  if (!satuan) e.satuan = "Satuan wajib diisi.";
  else if (!SATUAN.includes(satuan)) e.satuan = "Satuan harus kg atau kL.";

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

// ---------- Penawaran supplier ----------

/** Total penawaran = harga per kg x jumlah RFQ + ongkir. 0 bila isian belum valid. */
export function hitungTotal(form, qty) {
  const hargaRaw = String(form.harga_per_kg ?? "").trim();
  const ongkirRaw = String(form.ongkir ?? "").trim();
  if (THOUSANDS.test(hargaRaw) || THOUSANDS.test(ongkirRaw)) return 0;
  const harga = toNum(form.harga_per_kg);
  const ongkir = toNum(form.ongkir) ?? 0;
  const q = Number(qty);
  if (harga === null || Number.isNaN(harga) || harga <= 0) return 0;
  if (Number.isNaN(ongkir) || ongkir < 0 || !(q > 0)) return 0;
  return Math.round(harga * q + ongkir);
}

/** true bila tanggal batas (YYYY-MM-DD) sudah lewat dibanding hari ini (waktu lokal). */
export function rfqLewatBatas(deadline, now = new Date()) {
  if (!deadline) return false;
  const p = (n) => String(n).padStart(2, "0");
  const hariIni = `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
  return String(deadline).slice(0, 10) < hariIni;
}

/** Validasi form penawaran. rfq dipakai untuk membandingkan MOQ dengan jumlah yang diminta. */
export function validateQuote(form, rfq = {}) {
  const e = {};
  const cek = (key, label, { wajib = false, bulat = false, positif = false } = {}) => {
    const raw = String(form[key] ?? "").trim();
    if (raw === "") return wajib ? `${label} wajib diisi.` : null;
    if (THOUSANDS.test(raw)) return `${label}: tulis angka tanpa titik ribuan (contoh 14200).`;
    const n = Number(raw);
    if (Number.isNaN(n)) return `${label} harus berupa angka.`;
    if (positif ? n <= 0 : n < 0) return positif ? `${label} harus lebih dari 0.` : `${label} tidak boleh negatif.`;
    if (bulat && !Number.isInteger(n)) return `${label} harus bilangan bulat.`;
    return null;
  };
  const set = (k, msg) => {
    if (msg) e[k] = msg;
  };
  set("harga_per_kg", cek("harga_per_kg", `Harga per ${rfq.satuan || "kg"}`, { wajib: true, positif: true }));
  set("termin_hari", cek("termin_hari", "Termin", { wajib: true, bulat: true }));
  set("lead_hari", cek("lead_hari", "Lead time", { wajib: true, bulat: true }));
  set("moq_kg", cek("moq_kg", "MOQ", { wajib: true }));
  set("ongkir", cek("ongkir", "Ongkir"));
  if (!e.moq_kg && rfq.qty_kg && Number(form.moq_kg) > Number(rfq.qty_kg)) {
    e.moq_kg = `MOQ melebihi jumlah RFQ (${rfq.qty_kg} ${rfq.satuan || "kg"}).`;
  }
  if (String(form.catatan ?? "").length > 300) e.catatan = "Catatan maksimal 300 karakter.";
  return e;
}
