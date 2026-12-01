import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, rp } from '../api.js';
import { useAuth } from '../context.jsx';
import Icon from '../components/Icon.jsx';
import { Card, Progress } from '../components/ui.jsx';

const greet = () => { const h = new Date().getHours(); return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam'; };

export default function Home() {
  const nav = useNavigate();
  const { user } = useAuth();
  const [prices, setPrices] = useState([]);
  const [gb, setGb] = useState(null);
  useEffect(() => { api.get('/prices').then(setPrices); api.get('/groupbuys').then((g) => setGb(g[0])); }, []);

  return (
    <>
      <div className="hero">
        <div className="hero-sub">{greet()}</div>
        <div className="hero-name">{user.name}</div>
        <div className="hero-loc"><Icon name="pin" size={16} />{user.village || '[Desa]'}, {user.district || '[Kecamatan]'}</div>
      </div>
      <div className="pad pull-up">
        <Card>
          <div className="between"><b className="green">Harga hari ini</b><span className="small muted">Contoh data</span></div>
          {prices.map((p) => (
            <div className="price-row" key={p.name}>
              <span className="grow">{p.name}</span><b>{rp(p.price)}/{p.unit}</b>
              <span className="trend" style={{ color: p.trend === 'up' ? '#1F7A3E' : '#B3382C', transform: p.trend === 'down' ? 'scaleY(-1)' : 'none' }}><Icon name="trend" size={20} /></span>
            </div>
          ))}
        </Card>
        <div className="row gap">
          <button className="tile green-bg" onClick={() => nav('/jual')}><Icon name="camera" size={28} />Jual Panen</button>
          <button className="tile yellow-bg" onClick={() => nav('/beli-bareng')}><Icon name="cart" size={28} />Beli Bareng</button>
        </div>
        <h3 className="section">Beli Bareng di kecamatanmu</h3>
        {gb && (
          <Card onClick={() => nav('/beli-bareng')} style={{ cursor: 'pointer' }}>
            <div className="between bold"><span>{gb.name}</span><span>{gb.joined} / {gb.target} {gb.unit}</span></div>
            <div style={{ height: 10 }} />
            <Progress value={gb.joined} max={gb.target} />
            <div className="small muted" style={{ marginTop: 10 }}>Sisa {gb.target - gb.joined} {gb.unit}, tutup dalam {gb.deadlineDays} hari</div>
          </Card>
        )}
      </div>
    </>
  );
}
