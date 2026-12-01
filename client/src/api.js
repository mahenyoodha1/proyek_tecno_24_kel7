const handle = async (r) => {
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'Terjadi kesalahan');
  return data;
};
export const api = {
  get: (p) => fetch('/api' + p).then(handle),
  post: (p, body) =>
    fetch('/api' + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(handle),
};
export const rp = (n) => 'Rp' + Number(n).toLocaleString('id-ID');
export const fmtKg = (kg) => (kg >= 1000 ? `${kg / 1000} ton` : `${kg} kg`);
