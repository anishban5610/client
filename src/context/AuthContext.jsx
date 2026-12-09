import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, hasSessionHint, setSessionHint } from '../api.js';

const AuthContext = createContext(null);

/**
 * Provides `{ user, loading, login, register, logout, setUser }`.
 * `user` is null when logged out; `user.role` is 'buyer' or 'admin'.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(hasSessionHint());

  const logout = useCallback(() => {
    setSessionHint(false);
    setUser(null);
  }, []);
  const signOut = useCallback(() => {
    api.logout().catch(() => {}); // asks the server to clear the httpOnly cookie
    logout();
  }, [logout]);

  useEffect(() => {
    if (!hasSessionHint()) return;
    api.me().then((r) => setUser(r.user)).catch(logout).finally(() => setLoading(false));
  }, [logout]);

  useEffect(() => {
    window.addEventListener('auth:expired', logout);
    return () => window.removeEventListener('auth:expired', logout);
  }, [logout]);

  const accept = ({ user: u }) => {
    setSessionHint(true);
    setUser(u);
    return u;
  };

  const value = useMemo(
    () => ({
      user,
      loading,
      setUser,
      logout: signOut,
      login: async (identifier, password) => accept(await api.login({ identifier, password })),
      register: async (data) => accept(await api.register(data)),
    }),
    [user, loading, logout, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
