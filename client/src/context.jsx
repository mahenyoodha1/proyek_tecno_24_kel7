import { createContext, useCallback, useContext, useState } from 'react';

const AuthCtx = createContext(null);
const ToastCtx = createContext(() => {});
export const useAuth = () => useContext(AuthCtx);
export const useToast = () => useContext(ToastCtx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('tl_user') || 'null'));
  const save = (u) => { setUser(u); u ? localStorage.setItem('tl_user', JSON.stringify(u)) : localStorage.removeItem('tl_user'); };
  return <AuthCtx.Provider value={{ user, save, logout: () => save(null) }}>{children}</AuthCtx.Provider>;
}

export function ToastProvider({ children }) {
  const [msg, setMsg] = useState('');
  const show = useCallback((m) => { setMsg(m); setTimeout(() => setMsg(''), 2600); }, []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {msg && <div className="toast" role="status">{msg}</div>}
    </ToastCtx.Provider>
  );
}
