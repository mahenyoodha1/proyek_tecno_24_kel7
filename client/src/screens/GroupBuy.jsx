import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useToast } from '../context.jsx';
import Icon from '../components/Icon.jsx';
import { Button, Card, Label, Progress, Stepper, Thumb, TopBar } from '../components/ui.jsx';

export default function GroupBuy() {
  const toast = useToast();
  const [list, setList] = useState([]);
  const [sel, setSel] = useState('npk');
  const [qty, setQty] = useState(5);
  const [busy, setBusy] = useState(false);
  useEffect(() => { api.get('/groupbuys').then(setList); }, []);

  const g = list.find((x) => x.id === sel);
  const remain = g ? g.target - g.joined : 0;
  const q = Math.min(qty, Math.max(remain, 1));

  const join = async () => {
    setBusy(true);
    try {
      const upd = await api.post(`/groupbuys/${g.id}/join`, { qty: q });
      setList((l) => l.map((x) => (x.id === upd.id ? upd : x)));
      toast(upd.joined >= upd.target ? 'Kuota terpenuhi! Pesanan diteruskan ke distributor' : `Berhasil memesan ${q} ${g.unit}`);
    } catch (e) { toast(e.message); } finally { setBusy(false); }
  };

  if (!g) return <TopBar title="Beli Bareng" />;
  return (
    <>
      <TopBar title="Beli Bareng" sub="Harga grosir, dikirim ke titik kumpul" />
      <div className="pad" style={{ marginTop: 16 }}>
        <Card>
          <div className="row" style={{ gap: 12 }}>
            <Thumb color="#1F7A3E" size={56} />
            <div><div className="bold" style={{ fontSize: 18 }}>{g.name}</div><div className="small muted">{g.note}</div></div>
          </div>
          <div className="between bold" style={{ margin: '16px 0 8px' }}><span>Kuota terkumpul</span><span>{g.joined} / {g.target} {g.unit}</span></div>
          <Progress value={g.joined} max={g.target} />
          <div className="between small muted" style={{ marginTop: 8 }}><span>Sisa {remain} {g.unit}</span><span>Tutup {g.deadlineDays} hari lagi</span></div>
          {remain > 0 ? (
            <>
              <Label>Jumlah pesanan</Label>
              <Stepper value={q} onChange={setQty} max={remain} unit={g.unit} />
              <div className="between" style={{ marginTop: 14 }}><span>Harga grosir</span><b>{g.pricePerUnit ? `Rp${g.pricePerUnit.toLocaleString('id-ID')}` : '[Rp harga]'}/{g.unit}</b></div>
              <div className="gap"><Button variant="accent" disabled={busy} onClick={join}>Pesan {q} {g.unit}</Button></div>
            </>
          ) : (
            <div className="info" style={{ marginTop: 16 }}>Kuota terpenuhi. Pesanan sedang diproses ke distributor.</div>
          )}
        </Card>
        <div className="info row" style={{ gap: 10, marginTop: 12 }}><Icon name="truck" size={22} /><span>Jika kuota terpenuhi, pesanan dikonfirmasi ke distributor dan dikirim ke rumah Ketua Kelompok Tani.</span></div>
        <h3 className="section">Paket lain</h3>
        {list.filter((x) => x.id !== sel).map((x) => (
          <Card key={x.id} className="mb" onClick={() => { setSel(x.id); setQty(1); }} style={{ cursor: 'pointer' }}>
            <div className="between bold" style={{ marginBottom: 10 }}><span>{x.name}</span><span>{x.joined} / {x.target} {x.unit}</span></div>
            <Progress value={x.joined} max={x.target} />
          </Card>
        ))}
      </div>
    </>
  );
}
