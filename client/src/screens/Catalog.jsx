import { useEffect, useState } from 'react';
import { api, fmtKg, rp } from '../api.js';
import { useToast } from '../context.jsx';
import Icon from '../components/Icon.jsx';
import { Button, Card, Chip, Thumb, TopBar } from '../components/ui.jsx';

const COLORS = { Cabai: '#D6452F', Jagung: '#D99A12', Bawang: '#8E3B6B', Padi: '#7A8F2E' };

export default function Catalog() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('Semua');
  useEffect(() => {
    const t = setTimeout(() => api.get(`/harvests?commodity=${filter}&q=${encodeURIComponent(q)}`).then(setItems), 200);
    return () => clearTimeout(t);
  }, [q, filter]);

  const wa = (h) => window.open(`https://wa.me/${h.phone}?text=${encodeURIComponent(`Halo, saya tertarik dengan ${h.name} ${fmtKg(h.kg)} di TaniLangsung (${rp(h.price)}/kg).`)}`, '_blank');

  return (
    <>
      <TopBar title="Panen Terdekat" sub="Untuk pembeli: restoran, pabrik, pengepul" />
      <div className="pad">
        <div className="field with-icon" style={{ marginTop: 14 }}><Icon name="search" size={20} color="#566359" />
          <input placeholder="Cari komoditas" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="chips" style={{ margin: '12px 0 14px' }}>
          {['Semua', 'Cabai', 'Bawang', 'Jagung', 'Padi'].map((c) => <Chip key={c} on={c === filter} onClick={() => setFilter(c)}>{c}</Chip>)}
        </div>
        {items.length === 0 && <div className="muted center">Belum ada panen.</div>}
        {items.map((h) => (
          <Card key={h.id} className="mb">
            <div className="row" style={{ gap: 12 }}>
              {h.photo ? <img className="thumb" src={h.photo} alt="" style={{ width: 72, height: 72, objectFit: 'cover' }} /> : <Thumb color={COLORS[h.commodity]} />}
              <div className="grow">
                <div className="bold big">{h.name}</div>
                <div>{fmtKg(h.kg)} &middot; <b>{rp(h.price)}/kg</b></div>
                <div className="small muted row" style={{ gap: 4, marginTop: 4 }}><Icon name="pin" size={14} />{h.location}, siap {h.readyInDays === 0 ? 'sekarang' : `${h.readyInDays} hari`}</div>
              </div>
            </div>
            <div className="row" style={{ gap: 8, marginTop: 12 }}>
              <div className="grow"><Button icon="msg" style={{ height: 46, fontSize: 14 }} onClick={() => wa(h)}>Tawar via WhatsApp</Button></div>
              <div style={{ width: 84 }}><Button variant="outline" style={{ height: 46, fontSize: 14 }} onClick={() => toast('Chat dalam aplikasi: tahap berikutnya')}>Chat</Button></div>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
