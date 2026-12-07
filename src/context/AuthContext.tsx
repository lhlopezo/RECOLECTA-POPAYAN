import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../lib/api.ts';
import type { AuthUserProfile } from '../types.ts';

interface AuthContextValue {
  user: AuthUserProfile | null;
  token: string | null;
  loading: boolean;
  authError: string | null;
  bootstrapStatus: { localAdminClaimed: boolean; passcodeConfigured: boolean } | null;
  signInWithGoogle: () => Promise<void>;
  loginLocal: (username: string, password: string) => Promise<void>;
  claimInitialAdmin: (email: string, fullName: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshBootstrapStatus: () => Promise<void>;
}
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [bootstrapStatus, setBootstrapStatus] = useState<{localAdminClaimed:boolean;passcodeConfigured:boolean}|null>(null);

  const refreshBootstrapStatus = useCallback(async () => {
    try { setBootstrapStatus(await apiRequest<{localAdminClaimed:boolean;passcodeConfigured:boolean}>('/api/auth/bootstrap-status')); }
    catch { setBootstrapStatus({localAdminClaimed:true,passcodeConfigured:true}); }
  }, []);

  useEffect(() => { refreshBootstrapStatus(); }, [refreshBootstrapStatus]);

  const loginLocal = useCallback(async (username: string, password: string) => {
    setAuthError(null); setLoading(true);
    try {
      const res = await apiRequest<{token:string;user:AuthUserProfile}>('/api/auth/local-login', {
        method:'POST', body:{username,password},
      });
      setToken(res.token); setUser(res.user);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error de autenticación.';
      setAuthError(message); throw new Error(message);
    } finally { setLoading(false); }
  }, []);

  const logout = useCallback(async () => { setToken(null); setUser(null); setAuthError(null); }, []);
  const signInWithGoogle = useCallback(async () => {
    setAuthError('El acceso con Google fue deshabilitado. Utiliza el usuario y contraseña administrativos.');
  }, []);
  const claimInitialAdmin = useCallback(async () => {
    setAuthError('El administrador se configura mediante ADMIN_USERNAME y ADMIN_PASSWORD en el archivo .env.');
    throw new Error('Configura las credenciales en el archivo .env del servidor.');
  }, []);

  return <AuthContext.Provider value={{user,token,loading,authError,bootstrapStatus,signInWithGoogle,loginLocal,claimInitialAdmin,logout,refreshBootstrapStatus}}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const ctx=useContext(AuthContext);
  if(!ctx) throw new Error('useAuth debe utilizarse dentro de AuthProvider.');
  return ctx;
}
