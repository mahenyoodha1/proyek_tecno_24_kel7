import test from "node:test";
import assert from "node:assert/strict";
import { validateSupplier, validateProduk, numOrDefault } from "./validate.js";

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
