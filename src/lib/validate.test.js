import test from "node:test";
import assert from "node:assert/strict";
import { validateSupplier, validateProduk, numOrDefault, validateQuote, hitungTotal, rfqLewatBatas } from "./validate.js";

const supplierOk = { nama: "PT Sumber Manis", nib: "1234567890123", npwp: "11.222.333.4-123.000", rekening: "1234-5678-9012 (BCA)" };
const produkOk = { nama: "Gula Pasir Premium", satuan: "kg", harga: "14200", moq: "100", stok: "3500", lead_hari: "3", termin_hari: "30" };

test("supplier valid lolos", () => assert.deepEqual(validateSupplier(supplierOk), {}));
test("supplier: kolom kosong ditolak", () => {
  const e = validateSupplier({ nama: "", nib: "", npwp: "", rekening: "" });
  assert.deepEqual(Object.keys(e).sort(), ["nama", "nib", "npwp", "rekening"]);
});
test("supplier: NIB harus 13 digit", () => {
  assert.ok(validateSupplier({ ...supplierOk, nib: "123456789012" }).nib);
  assert.ok(validateSupplier({ ...supplierOk, nib: "12345678-A" }).nib);
});
test("supplier: NPWP 15 atau 16 digit", () => {
  assert.equal(validateSupplier({ ...supplierOk, npwp: "1122233341230000" }).npwp, undefined);
  assert.ok(validateSupplier({ ...supplierOk, npwp: "12345" }).npwp);
});
test("supplier: rekening 8-16 digit", () => assert.ok(validateSupplier({ ...supplierOk, rekening: "123" }).rekening));

test("produk valid lolos", () => assert.deepEqual(validateProduk(produkOk), {}));
test("produk: nama kosong dan harga 0 ditolak", () => {
  const e = validateProduk({ ...produkOk, nama: " ", harga: "0" });
  assert.ok(e.nama && e.harga);
});
test("produk: angka negatif ditolak", () => {
  for (const k of ["moq", "stok", "lead_hari", "termin_hari"]) assert.ok(validateProduk({ ...produkOk, [k]: "-5" })[k], k);
});
test("produk: titik ribuan ditolak", () => assert.ok(validateProduk({ ...produkOk, harga: "14.200" }).harga));
test("produk: lead/termin harus bulat, huruf ditolak", () => {
  assert.ok(validateProduk({ ...produkOk, lead_hari: "2.5" }).lead_hari);
  assert.ok(validateProduk({ ...produkOk, stok: "abc" }).stok);
});
test("produk: termin 0 (tunai) sah", () => assert.equal(validateProduk({ ...produkOk, termin_hari: "0" }).termin_hari, undefined));
test("kolom kosong memakai default, 0 tetap 0", () => {
  assert.equal(numOrDefault({ moq: "" }, "moq"), 100);
  assert.equal(numOrDefault({ termin_hari: "0" }, "termin_hari"), 0);
  assert.equal(numOrDefault({ stok: "" }, "stok"), 0);
});

// ---------- penawaran supplier ----------
const rfqOk = { qty_kg: 500 };
const quoteOk = { harga_per_kg: "14000", termin_hari: "30", lead_hari: "3", moq_kg: "100", ongkir: "100000", catatan: "" };

test("penawaran valid lolos", () => assert.deepEqual(validateQuote(quoteOk, rfqOk), {}));
test("penawaran: kolom wajib kosong ditolak, ongkir boleh kosong", () => {
  const e = validateQuote({ harga_per_kg: "", termin_hari: "", lead_hari: "", moq_kg: "", ongkir: "", catatan: "" }, rfqOk);
  assert.deepEqual(Object.keys(e).sort(), ["harga_per_kg", "lead_hari", "moq_kg", "termin_hari"]);
});
test("penawaran: harga 0, negatif, dan titik ribuan ditolak", () => {
  assert.ok(validateQuote({ ...quoteOk, harga_per_kg: "0" }, rfqOk).harga_per_kg);
  assert.ok(validateQuote({ ...quoteOk, harga_per_kg: "-5" }, rfqOk).harga_per_kg);
  assert.ok(validateQuote({ ...quoteOk, harga_per_kg: "14.000" }, rfqOk).harga_per_kg);
});
test("penawaran: termin dan lead negatif atau pecahan ditolak, termin 0 (tunai) sah", () => {
  assert.ok(validateQuote({ ...quoteOk, termin_hari: "-1" }, rfqOk).termin_hari);
  assert.ok(validateQuote({ ...quoteOk, lead_hari: "2.5" }, rfqOk).lead_hari);
  assert.equal(validateQuote({ ...quoteOk, termin_hari: "0" }, rfqOk).termin_hari, undefined);
});
test("penawaran: MOQ tidak boleh melebihi jumlah RFQ", () => {
  assert.ok(validateQuote({ ...quoteOk, moq_kg: "501" }, rfqOk).moq_kg);
  assert.equal(validateQuote({ ...quoteOk, moq_kg: "500" }, rfqOk).moq_kg, undefined);
});
test("penawaran: ongkir negatif ditolak, catatan terlalu panjang ditolak", () => {
  assert.ok(validateQuote({ ...quoteOk, ongkir: "-1" }, rfqOk).ongkir);
  assert.ok(validateQuote({ ...quoteOk, catatan: "x".repeat(301) }, rfqOk).catatan);
});
test("hitungTotal = harga x jumlah + ongkir", () => {
  assert.equal(hitungTotal(quoteOk, 500), 7100000);
  assert.equal(hitungTotal({ ...quoteOk, ongkir: "" }, 500), 7000000);
});
test("hitungTotal bernilai 0 bila isian belum valid", () => {
  assert.equal(hitungTotal({ ...quoteOk, harga_per_kg: "" }, 500), 0);
  assert.equal(hitungTotal({ ...quoteOk, harga_per_kg: "14.000" }, 500), 0);
  assert.equal(hitungTotal(quoteOk, 0), 0);
});
test("rfqLewatBatas membandingkan tanggal batas dengan hari ini", () => {
  const sekarang = new Date(2026, 0, 15, 10, 0, 0);
  assert.equal(rfqLewatBatas("2026-01-14", sekarang), true);
  assert.equal(rfqLewatBatas("2026-01-15", sekarang), false);
  assert.equal(rfqLewatBatas("2026-01-16", sekarang), false);
  assert.equal(rfqLewatBatas(null, sekarang), false);
});

test("satuan produk: kg dan kL diterima, lainnya ditolak", () => {
  for (const satuan of ["kg", "kL", "kl"]) assert.equal(validateProduk({ nama: "Minyak", satuan, harga: "15000" }).satuan, undefined);
  assert.ok(validateProduk({ nama: "Minyak", satuan: "karung", harga: "15000" }).satuan);
});
