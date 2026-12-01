import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth, useToast } from '../context.jsx';
import Icon from '../components/Icon.jsx';
import { Button, Label } from '../components/ui.jsx';

export default function Login() {
  const nav = useNavigate();
  const toast = useToast();
  const { save } = useAuth();
  const [phone, setPhone] = useState('');
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState('');
  const [verified, setVerified] = useState(false);
  const [profile, setProfile] = useState({ name: '', village: '', district: '' });
  const [busy, setBusy] = useState(false);

  const run = async (fn) => { setBusy(true); try { await fn(); } catch (e) { toast(e.message); } finally { setBusy(false); } };
  const sendOtp = () => run(async () => { const r = await api.post('/auth/otp', { phone: '62' + phone.replace(/^0/, '') }); setSent(true); setDevCode(r.devCode); toast('Kode OTP dikirim'); });
  const verify = () => run(async () => { await api.post('/auth/verify', { phone: '62' + phone.replace(/^0/, ''), code }); setVerified(true); });
  const finish = () => {
    if (!profile.name.trim()) return toast('Isi nama dulu');
    save({ phone, ...profile }); nav('/', { replace: true });
  };

  return (
    <div className="screen login">
      <div className="logo"><Icon name="sprout" size={36} color="#fff" /></div>
      <h1>TaniLangsung</h1>
      <p className="muted">Jual panen langsung ke pembeli, beli pupuk bareng-bareng.</p>

      {!verified ? (
        <>
          <Label>Nomor HP</Label>
          <div className="row">
            <div className="field prefix">+62</div>
            <input className="field grow" inputMode="numeric" placeholder="812 3456 7890" value={phone} onChange={(e) => setPhone(e.target.value.replace(/[^\d ]/g, ''))} />
          </div>
          <div className="gap"><Button disabled={busy || phone.replace(/\D/g, '').length < 8} onClick={sendOtp}>Kirim kode OTP via WhatsApp</Button></div>
          <div className="gap-sm"><Button variant="outline" disabled={busy || phone.replace(/\D/g, '').length < 8} onClick={sendOtp}>Kirim lewat SMS</Button></div>

          <Label>Masukkan kode 6 digit</Label>
          <input className="field otp" inputMode="numeric" maxLength={6} disabled={!sent} placeholder="••••••" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
          {sent && devCode && <div className="hint">Mode demo, kode: <b>{devCode}</b></div>}
          <div className="gap"><Button disabled={busy || code.length !== 6} onClick={verify}>Masuk</Button></div>
          <div className="info">Tanpa password dan tanpa email. Setelah masuk, isi nama, desa/kecamatan, dan komoditas utama.</div>
        </>
      ) : (
        <>
          <Label>Nama</Label>
          <input className="field" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} placeholder="Pak Budi" />
          <Label>Desa</Label>
          <input className="field" value={profile.village} onChange={(e) => setProfile({ ...profile, village: e.target.value })} placeholder="[Desa]" />
          <Label>Kecamatan</Label>
          <input className="field" value={profile.district} onChange={(e) => setProfile({ ...profile, district: e.target.value })} placeholder="[Kecamatan]" />
          <div className="gap"><Button onClick={finish}>Simpan & mulai</Button></div>
        </>
      )}
    </div>
  );
}
