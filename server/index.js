import express from 'express';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

// ---------- Data contoh (in-memory, hilang saat server restart) ----------
const prices = [
  { name: 'Cabai merah', price: 35000, unit: 'kg', trend: 'up' },
  { name: 'Bawang merah', price: 28000, unit: 'kg', trend: 'down' },
  { name: 'Jagung', price: 5500, unit: 'kg', trend: 'up' },
  { name: 'Padi (GKP)', price: 6200, unit: 'kg', trend: 'up' },
];
let harvests = [
  { id: 1, commodity: 'Cabai', name: 'Cabai merah', kg: 200, price: 35000, location: '[Desa]', readyInDays: 3, phone: '6281200000001' },
  { id: 2, commodity: 'Jagung', name: 'Jagung pipil', kg: 1000, price: 5500, location: '[Desa]', readyInDays: 5, phone: '6281200000002' },
  { id: 3, commodity: 'Bawang', name: 'Bawang merah', kg: 500, price: 28000, location: '[Desa]', readyInDays: 7, phone: '6281200000003' },
];
const groupbuys = [
  { id: 'npk', name: 'Pupuk NPK', note: 'Paket grosir per kecamatan', unit: 'sak', target: 20, joined: 15, deadlineDays: 7, pricePerUnit: null },
  { id: 'bibit', name: 'Bibit cabai', note: 'Paket grosir per kecamatan', unit: 'paket', target: 50, joined: 32, deadlineDays: 10, pricePerUnit: null },
];
const otps = new Map();
let nextId = 4;

const bad = (res, msg) => res.status(400).json({ error: msg });

// ---------- Auth (OTP demo) ----------
app.post('/api/auth/otp', (req, res) => {
  const phone = String(req.body.phone || '').replace(/\D/g, '');
  if (phone.length < 9 || phone.length > 13) return bad(res, 'Nomor HP tidak valid');
  const code = String(Math.floor(100000 + Math.random() * 900000));
  otps.set(phone, { code, exp: Date.now() + 5 * 60 * 1000 });
  console.log(`[OTP demo] ${phone} -> ${code}`);
  // Produksi: kirim lewat penyedia WhatsApp/SMS, jangan kembalikan kode ke klien.
  res.json({ ok: true, devCode: code });
});
app.post('/api/auth/verify', (req, res) => {
  const phone = String(req.body.phone || '').replace(/\D/g, '');
  const o = otps.get(phone);
  if (!o || o.exp < Date.now() || o.code !== String(req.body.code)) return bad(res, 'Kode salah atau kedaluwarsa');
  otps.delete(phone);
  res.json({ ok: true, user: { phone } });
});

// ---------- Harga ----------
app.get('/api/prices', (_req, res) => res.json(prices));

// ---------- Panen ----------
app.get('/api/harvests', (req, res) => {
  const { commodity, q } = req.query;
  let list = harvests;
  if (commodity && commodity !== 'Semua') list = list.filter((h) => h.commodity === commodity);
  if (q) list = list.filter((h) => h.name.toLowerCase().includes(String(q).toLowerCase()));
  res.json(list);
});
app.post('/api/harvests', (req, res) => {
  const { commodity, kg, price, readyInDays, location, phone, photo } = req.body;
  if (!['Cabai', 'Bawang', 'Jagung', 'Padi'].includes(commodity)) return bad(res, 'Komoditas tidak valid');
  if (!(kg > 0) || !(price > 0)) return bad(res, 'Berat dan harga harus lebih dari 0');
  const names = { Cabai: 'Cabai merah', Bawang: 'Bawang merah', Jagung: 'Jagung pipil', Padi: 'Padi (GKP)' };
  const h = { id: nextId++, commodity, name: names[commodity], kg: Number(kg), price: Number(price), location: location || '[Desa]', readyInDays: Number(readyInDays) || 0, phone: String(phone || ''), photo: photo || null };
  harvests = [h, ...harvests];
  res.status(201).json(h);
});

// ---------- Beli bareng ----------
app.get('/api/groupbuys', (_req, res) => res.json(groupbuys));
app.post('/api/groupbuys/:id/join', (req, res) => {
  const g = groupbuys.find((x) => x.id === req.params.id);
  const qty = Number(req.body.qty);
  if (!g) return res.status(404).json({ error: 'Paket tidak ditemukan' });
  if (!Number.isInteger(qty) || qty < 1) return bad(res, 'Jumlah tidak valid');
  if (g.joined + qty > g.target) return bad(res, `Sisa kuota hanya ${g.target - g.joined} ${g.unit}`);
  g.joined += qty;
  res.json(g);
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`API TaniLangsung di http://localhost:${PORT}`));
