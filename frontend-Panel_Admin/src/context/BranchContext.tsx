import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useQuery } from '@tanstack/react-query';
import { branchesApi } from '../features/branches/api/branches.api';
import type { BranchView } from '../types/branch.types';
import { useAuth } from './AuthContext';

const SELECTED_BRANCH_KEY = 'taxiapp_selected_branch_id';

interface BranchContextValue {
  branches: BranchView[];
  isLoadingBranches: boolean;
  /** null significa "Todas las sucursales" (solo para ADMIN) */
  selectedBranchId: string | null;
  selectedBranch: BranchView | null;
  canSwitchBranch: boolean;
  setSelectedBranchId: (branchId: string | null) => void;
  refetchBranches: () => Promise<void>;
}

const BranchContext = createContext<BranchContextValue | undefined>(undefined);

function getStoredBranchId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(SELECTED_BRANCH_KEY) || null;
  } catch {
    return null;
  }
}

/**
 * Administra el listado de sucursales y el alcance activo del espacio de trabajo.
 * - ADMIN: puede alternar entre "Todas las sucursales" o una sucursal específica.
 * - BRANCH_ADMIN: siempre fijado a su propia sucursal.
 */
export function BranchProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated } = useAuth();
  const isGlobalAdmin = user?.role === 'ADMIN';

  const [storedAdminBranchId, setStoredAdminBranchId] = useState<string | null>(
    getStoredBranchId,
  );

  const { data: branches = [], isLoading, refetch } = useQuery({
    queryKey: ['branches', user?.id],
    queryFn: () => branchesApi.listBranches(),
    enabled: isAuthenticated,
    staleTime: 60_000,
  });

  // Limpia selección guardada si ya no existe en la lista real de sucursales
  useEffect(() => {
    if (!isGlobalAdmin || !storedAdminBranchId || branches.length === 0) return;
    const exists = branches.some((b) => b.id === storedAdminBranchId);
    if (!exists) {
      setStoredAdminBranchId(null);
      try {
        window.localStorage.removeItem(SELECTED_BRANCH_KEY);
      } catch {
        // Ignora restricciones de almacenamiento
      }
    }
  }, [isGlobalAdmin, storedAdminBranchId, branches]);

  const setSelectedBranchId = useCallback(
    (branchId: string | null) => {
      if (!isGlobalAdmin) return;
      setStoredAdminBranchId(branchId);
      try {
        if (branchId) {
          window.localStorage.setItem(SELECTED_BRANCH_KEY, branchId);
        } else {
          window.localStorage.removeItem(SELECTED_BRANCH_KEY);
        }
      } catch {
        // Ignora restricciones de almacenamiento
      }
    },
    [isGlobalAdmin],
  );

  const effectiveBranchId = isGlobalAdmin
    ? storedAdminBranchId
    : (user?.branchId ?? branches[0]?.id ?? null);

  const selectedBranch = useMemo(
    () => branches.find((b) => b.id === effectiveBranchId) ?? null,
    [branches, effectiveBranchId],
  );

  const refetchBranches = useCallback(async () => {
    await refetch();
  }, [refetch]);

  const value = useMemo<BranchContextValue>(
    () => ({
      branches,
      isLoadingBranches: isLoading,
      selectedBranchId: effectiveBranchId,
      selectedBranch,
      canSwitchBranch: isGlobalAdmin,
      setSelectedBranchId,
      refetchBranches,
    }),
    [
      branches,
      isLoading,
      effectiveBranchId,
      selectedBranch,
      isGlobalAdmin,
      setSelectedBranchId,
      refetchBranches,
    ],
  );

  return (
    <BranchContext.Provider value={value}>{children}</BranchContext.Provider>
  );
}

export function useBranch(): BranchContextValue {
  const ctx = useContext(BranchContext);
  if (!ctx) {
    throw new Error('useBranch debe usarse dentro de un BranchProvider');
  }
  return ctx;
}
