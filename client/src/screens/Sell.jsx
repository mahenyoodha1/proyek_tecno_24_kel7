import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, rp } from '../api.js';
import { useAuth, useToast } from '../context.jsx';
import Icon from '../components/Icon.jsx';
import { Button, Chip, Label, Stepper, TopBar } from '../components/ui.jsx';

const COMMODITIES = ['Cabai', 'Bawang', 'Jagung', 'Padi'];

export default function Sell() {
  const nav = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const fileRef = useRef(null);
  const [prices, setPrices] = useState([]);
  const [commodity, setCommodity] = useState('Cabai');
  const [kg, setKg] = useState(200);
  const [days, setDays] = useState(3);
  const [price, setPrice] = useState(35000);
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { api.get('/prices').then(setPrices); }, []);
  const market = prices.find((p) => p.name.startsWith(commodity));
  const pick = (c) => { setCommodity(c); const m = prices.find((p) => p.name.startsWith(c)); if (m) setPrice(m.price); };
  const onFile = (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    if (f.size > 2 * 1024 * 1024) return toast('Foto maksimal 2 MB');
    const r = new FileReader(); r.onload = () => setPhoto(r.result); r.readAsDataURL(f);
  };
  const submit = async () => {
    setBusy(true);
    try {
      await api.post('/harvests', { commodity, kg, price, readyInDays: days, location: user.village, phone: '62' + user.phone.replace(/^0/, ''), photo });
      toast('Panen berhasil diposting'); nav('/katalog');
    } catch (e) { toast(e.message); } finally { setBusy(false); }
  };

  return (
    <>
      <TopBar title="Jual Panen" sub="Isi cepat, tidak sampai 1 menit" onBack={() => nav(-1)} />
      <div className="pad">
        <button className="upload" onClick={() => fileRef.current.click()}>
          {photo ? <img src={photo} alt="Foto panen" /> : <><Icon name="camera" size={32} />Ambil foto hasil panen</>}
        </button>
        <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={onFile} />
        <Label>Komoditas</Label>
        <div className="chips">{COMMODITIES.map((c) => <Chip key={c} on={c === commodity} onClick={() => pick(c)}>{c}</Chip>)}</div>
        <Label>Estimasi berat</Label>
        <Stepper value={kg} onChange={setKg} step={10} unit="kg" />
        <Label>Tanggal siap panen</Label>
        <div className="field with-icon"><Icon name="clock" size={20} />
          <select value={days} onChange={(e) => setDays(Number(e.target.value))}>
            {[0, 1, 2, 3, 5, 7, 14].map((d) => <option key={d} value={d}>{d === 0 ? 'Siap sekarang' : `${d} hari lagi`}</option>)}
          </select>
        </div>
        <Label>Harga yang diharapkan</Label>
        <div className="field with-icon"><span>Rp</span>
          <input type="number" min="1" value={price} onChange={(e) => setPrice(Number(e.target.value))} /><span>/ kg</span>
        </div>
        {market && <div className="hint-green">Harga pasar hari ini {rp(market.price)}/kg (contoh)</div>}
        <div className="est"><span>Perkiraan nilai</span><b>{rp(kg * price)}</b></div>
        <div className="gap"><Button disabled={busy || !(kg > 0) || !(price > 0)} onClick={submit}>Posting Panen</Button></div>
      </div>
    </>
  );
}
