import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { authApi } from '../features/auth/api/auth.api';
import {
  ApiError,
  clearStoredTokens,
  getStoredTokens,
  registerAuthListeners,
  setStoredTokens,
} from '../lib/api-client';
import {
  isWebAdminRole,
  type BranchSummary,
  type LoginPayload,
  type UserSummary,
} from '../types/auth.types';

interface AuthContextValue {
  user: UserSummary | null;
  branch: BranchSummary | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  logout: () => void;
  refreshMe: () => Promise<void>;
  updateLocalUser: (nextUser: UserSummary) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const MOBILE_ROLE_DENIED_MESSAGE =
  'Esta cuenta corresponde a la aplicación móvil. El panel web es exclusivo para administradores (ADMIN / BRANCH_ADMIN).';

/**
 * Proveedor global de autenticación JWT con hidratación vía /auth/me y filtro de roles web.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserSummary | null>(null);
  const [branch, setBranch] = useState<BranchSummary | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const clearSession = useCallback(() => {
    clearStoredTokens();
    setUser(null);
    setBranch(null);
  }, []);

  const hydrateSession = useCallback(async () => {
    const tokens = getStoredTokens();
    if (!tokens) {
      setUser(null);
      setBranch(null);
      setIsLoading(false);
      return;
    }

    try {
      const me = await authApi.getMe();
      if (!isWebAdminRole(me.user.role) || me.user.status !== 'ACTIVE') {
        clearSession();
        return;
      }
      setUser(me.user);
      setBranch(me.branch);
    } catch {
      clearSession();
    } finally {
      setIsLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    const unregister = registerAuthListeners({
      onUnauthorized: clearSession,
      onSessionRefreshed: (session) => {
        if (isWebAdminRole(session.user.role) && session.user.status === 'ACTIVE') {
          setUser(session.user);
          setBranch(session.branch);
        } else {
          clearSession();
        }
      },
    });

    void hydrateSession();
    return unregister;
  }, [clearSession, hydrateSession]);

  const login = useCallback(
    async (payload: LoginPayload) => {
      const session = await authApi.login(payload);

      if (!isWebAdminRole(session.user.role)) {
        clearSession();
        throw new ApiError(403, 'FORBIDDEN_ROLE', MOBILE_ROLE_DENIED_MESSAGE);
      }

      if (session.user.status !== 'ACTIVE') {
        clearSession();
        throw new ApiError(
          401,
          'ACCOUNT_INACTIVE',
          'Tu cuenta no se encuentra activa. Contacta con administración.',
        );
      }

      setStoredTokens(session.tokens);
      setUser(session.user);
      setBranch(session.branch);
    },
    [clearSession],
  );

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const refreshMe = useCallback(async () => {
    const me = await authApi.getMe();
    if (!isWebAdminRole(me.user.role)) {
      clearSession();
      return;
    }
    setUser(me.user);
    setBranch(me.branch);
  }, [clearSession]);

  const updateLocalUser = useCallback((nextUser: UserSummary) => {
    setUser(nextUser);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      branch,
      isAuthenticated: Boolean(user),
      isLoading,
      login,
      logout,
      refreshMe,
      updateLocalUser,
    }),
    [user, branch, isLoading, login, logout, refreshMe, updateLocalUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe usarse dentro de un AuthProvider');
  }
  return ctx;
}
