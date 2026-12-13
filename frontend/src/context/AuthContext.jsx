import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getCurrentUser, loginAccount, logoutAccount, registerAccount } from '../api/authApi.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try { setUser(await getCurrentUser()); }
    catch { setUser(null); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { refreshUser(); }, [refreshUser]);

  const login = useCallback(async (credentials) => {
    const signedInUser = await loginAccount(credentials);
    setUser(signedInUser);
    return signedInUser;
  }, []);

  const register = useCallback(async (details) => {
    // Registration deliberately leaves the browser unauthenticated until email verification.
    setUser(null);
    return registerAccount(details);
  }, []);

  const logout = useCallback(async () => {
    try { await logoutAccount(); }
    finally { setUser(null); }
  }, []);

  const value = useMemo(() => ({ user, loading, login, register, logout, refreshUser }),
    [user, loading, login, register, logout, refreshUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
