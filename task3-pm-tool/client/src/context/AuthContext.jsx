import { createContext, useContext, useState } from 'react';
import { api } from '../api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

const read = () => {
  try { return JSON.parse(localStorage.getItem('pm-auth')) || { token: null, user: null }; }
  catch { return { token: null, user: null }; }
};

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(read);
  const save = (data) => { localStorage.setItem('pm-auth', JSON.stringify(data)); setAuth(data); };
  const login = async (email, password) => save(await api('/auth/login', { method: 'POST', body: { email, password } }));
  const register = async (name, email, password) => save(await api('/auth/register', { method: 'POST', body: { name, email, password } }));
  const logout = () => { localStorage.removeItem('pm-auth'); setAuth({ token: null, user: null }); };
  return <AuthContext.Provider value={{ ...auth, login, register, logout }}>{children}</AuthContext.Provider>;
}
