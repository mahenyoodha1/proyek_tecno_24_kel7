import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import DashboardBuyer from "./pages/DashboardBuyer";
import KatalogProduk from "./pages/KatalogProduk";
import DetailProduk from "./pages/DetailProduk";
import BuatRfq from "./pages/BuatRfq";
import BandingkanPenawaran from "./pages/BandingkanPenawaran";
import KonfirmasiPo from "./pages/KonfirmasiPo";
import DaftarSupplier from "./pages/supplier/DaftarSupplier";
import SupplierHome from "./pages/supplier/SupplierHome";
import ProdukForm from "./pages/supplier/ProdukForm";
import RfqMasuk from "./pages/supplier/RfqMasuk";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<DashboardBuyer />} />
        <Route path="/katalog" element={<KatalogProduk />} />
        <Route path="/katalog/:produkId" element={<DetailProduk />} />
        <Route path="/rfq/new" element={<BuatRfq />} />
        <Route path="/rfq/quotes" element={<BandingkanPenawaran />} />
        <Route path="/rfq/:rfqId/quotes" element={<BandingkanPenawaran />} />
        <Route path="/po/confirm" element={<KonfirmasiPo />} />
        <Route path="/supplier" element={<SupplierHome />} />
        <Route path="/supplier/daftar" element={<DaftarSupplier />} />
        <Route path="/supplier/produk/baru" element={<ProdukForm />} />
        <Route path="/supplier/produk/:id" element={<ProdukForm />} />
        <Route path="*" element={<Navigate to="/" replace />} />
        <Route path="/supplier/rfq" element={<RfqMasuk />} />
      </Routes>
    </BrowserRouter>
  );
}
