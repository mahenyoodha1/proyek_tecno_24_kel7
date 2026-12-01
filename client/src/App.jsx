import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { useAuth } from './context.jsx';
import BottomNav from './components/BottomNav.jsx';
import Login from './screens/Login.jsx';
import Home from './screens/Home.jsx';
import Sell from './screens/Sell.jsx';
import Catalog from './screens/Catalog.jsx';
import GroupBuy from './screens/GroupBuy.jsx';
import Profile from './screens/Profile.jsx';

function Shell() {
  const { user } = useAuth();
  if (!user?.name) return <Navigate to="/masuk" replace />;
  return (
    <div className="screen">
      <div className="content"><Outlet /></div>
      <BottomNav />
    </div>
  );
}

export default function App() {
  return (
    <div className="phone-frame">
      <Routes>
        <Route path="/masuk" element={<Login />} />
        <Route element={<Shell />}>
          <Route path="/" element={<Home />} />
          <Route path="/katalog" element={<Catalog />} />
          <Route path="/jual" element={<Sell />} />
          <Route path="/beli-bareng" element={<GroupBuy />} />
          <Route path="/profil" element={<Profile />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}
