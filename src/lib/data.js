// Data selaras Figcraft "Pasok Prima-HiFi-Mobile.figcraft" (5 frame).

export const account = {
  greeting: "Halo, Rafi",
  company: "PT Sinar Jaya",
  initial: "R",
  city: "Magelang",
  credit: "Rp 180.000.000",
  creditUsed: "Terpakai Rp0 · 100% tersedia",
  creditStatus: "Status: limit aman",
};

export const stats = [
  { label: "Buat RFQ", sub: "1 menit", icon: "doc", to: "/rfq/new" },
  { label: "Katalog", sub: "4 supplier", icon: "search", to: "/katalog" },
  { label: "Riwayat", sub: "12 PO", icon: "clock", to: "/po/confirm" },
];

export const activeRfqs = [
  {
    initial: "SM",
    product: "Gula Pasir Premium",
    detail: "500 kg · 4 penawaran masuk",
    chip: "Berakhir 2 hari",
    tone: "amber",
    to: "/rfq/quotes",
  },
  {
    initial: "MG",
    product: "Minyak Goreng 200 L",
    detail: "Menunggu penawaran · 1 hari",
    chip: "Baru",
    tone: "blue",
    to: "/rfq/new",
  },
];

export const product = {
  name: "Gula Pasir Premium",
  variant: "1 kg · kemasan karung 25 kg",
  grade: "Grade A",
  stock: "3.500 kg tersedia",
  stockValue: "3.500 kg",
  location: "Gudang Semarang · siap kirim",
  supplier: "PT Sumber Manis",
  supplierInitial: "SM",
  verified: "NIB & NPWP terverifikasi",
  price: "Rp14.200",
  unit: "/ kg",
  term: "Termin 30 hari",
  note: "MOQ 100 kg · ongkir dari Rp250.000",
  moq: "100 kg",
  lead: "3 hari",
  packaging: "Karung 25 kg",
  pricePerKg: 14200,
  qty: 500,
  estTotal: "Rp7.100.000",
};

export const rfqDraft = {
  product: "Gula Pasir Premium 1 kg",
  supplierLine: "PT Sumber Manis · Grade A",
  qty: "500 kg",
  qtyHint: "Kelipatan 100 kg",
  city: "Magelang",
  cityHint: "Jawa Tengah",
  deadline: "Jumat, 12 Des",
  deadlineYear: "2025",
  termHint: "bisa dinegosiasi",
  terms: ["Tunai", "14 hari", "30 hari", "45 hari"],
  activeTerm: "30 hari",
  broadcast: "Dikirim ke 4 supplier terverifikasi",
  broadcastSub: "Penawaran masuk rata-rata 6 jam",
  estTotal: "Rp7.100.000",
  estNote: "sudah termasuk ongkir",
};

export const quotes = [
  {
    id: "A",
    initial: "A",
    name: "Supplier A",
    verified: true,
    pricePerKg: "Rp14.200 / kg",
    total: "Rp7.350.000",
    termChip: "Termin 30 hr",
    leadChip: "Lead 3 hr",
    shippingChip: "Ongkir 250rb",
    shippingTone: "amber",
    selected: false,
    best: false,
  },
  {
    id: "B",
    initial: "B",
    name: "Supplier B",
    verified: true,
    pricePerKg: "Rp13.900 / kg",
    total: "Rp7.100.000",
    termChip: "Termin 14 hr",
    leadChip: "Lead 5 hr",
    shippingChip: "Ongkir 150rb",
    shippingTone: "amber",
    selected: true,
    best: true,
  },
  {
    id: "C",
    initial: "C",
    name: "Supplier C",
    verified: true,
    pricePerKg: "Rp14.500 / kg",
    total: "Rp7.250.000",
    termChip: "Termin 45 hr",
    leadChip: "Lead 2 hr",
    shippingChip: "Ongkir Rp0",
    shippingTone: "green",
    selected: false,
    best: false,
  },
];

export const quoteMeta = {
  rfqId: "RFQ-0421",
  product: "Gula Pasir Premium · 500 kg",
  title: "4 Penawaran",
  sort: "Termurah",
  summarySub: "Kirim ke Magelang · batas Jumat, 12 Des",
  note: "Total sudah termasuk ongkir & biaya termin.",
  cta: "Pilih Supplier B & Lanjut",
  ctaSub: "Total Rp7.100.000 · hemat Rp250.000",
};

export const po = {
  supplier: "Supplier B",
  initial: "SB",
  verified: "NIB & NPWP terverifikasi",
  address: "PT Bumi Pangan · Semarang",
  since: "Terverifikasi sejak 2023",
  item: "Gula Pasir Premium 1 kg",
  qtyLine: "500 kg × Rp13.900",
  packLine: "MOQ 100 kg · 30 karung",
  subtotalItem: "Rp6.950.000",
  rows: [
    { label: "Subtotal barang", value: "Rp6.950.000" },
    { label: "Ongkir", value: "Rp150.000" },
    { label: "Biaya termin 14 hari", value: "Rp0" },
  ],
  totalLabel: "Total dibayar",
  total: "Rp7.100.000",
  termChip: "Disetujui 14 hari dari 30",
  flow: ["PO dibuat", "Konfirmasi", "Invoice terbit"],
  draftNote: "PO masih draft — konfirmasi diperlukan.",
  cta: "Terima & Lanjut ke Pembayaran",
  ctaSub: "Invoice terbit setelah konfirmasi",
};
