import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context.jsx';
import { Button, Card, TopBar } from '../components/ui.jsx';

export default function Profile() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  return (
    <>
      <TopBar title="Profil" />
      <div className="pad" style={{ marginTop: 16 }}>
        <Card>
          <div className="bold big">{user.name}</div>
          <div className="muted" style={{ marginTop: 4 }}>+62 {user.phone}</div>
          <div className="muted">{user.village || '[Desa]'}, {user.district || '[Kecamatan]'}</div>
        </Card>
        <div className="gap"><Button variant="outline" onClick={() => { logout(); nav('/masuk'); }}>Keluar</Button></div>
      </div>
    </>
  );
}
