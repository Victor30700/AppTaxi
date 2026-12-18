import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { env } from '../config/env';
import { systemSettingsApi } from '../features/system-settings/api/system-settings.api';
import type {
  PublicSystemSettingsResponse,
  SystemBranding,
} from '../features/system-settings/types/system-settings.types';

export const SYSTEM_BRANDING_QUERY_KEY = ['system-settings', 'branding'] as const;
export const SYSTEM_MAP_QUERY_KEY = ['system-settings', 'map'] as const;

const DEFAULT_BRANDING: SystemBranding = {
  appName: env.appName,
  logoUrl: null,
  supportPhone: null,
  supportPhoneCountryCode: null,
  supportPhoneNumber: null,
  supportEmail: null,
};

interface BrandingContextValue {
  branding: SystemBranding;
  updatedAt: string | null;
  isLoading: boolean;
  setBrandingData: (next: PublicSystemSettingsResponse) => void;
  invalidateBranding: () => Promise<void>;
}

const BrandingContext = createContext<BrandingContextValue | undefined>(
  undefined,
);

export function BrandingProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: SYSTEM_BRANDING_QUERY_KEY,
    queryFn: () => systemSettingsApi.getPublicBranding(),
    staleTime: 60_000,
    retry: 1,
  });

  const branding = useMemo<SystemBranding>(() => {
    if (!data?.branding) return DEFAULT_BRANDING;
    return {
      ...DEFAULT_BRANDING,
      ...data.branding,
      appName: data.branding.appName?.trim() || env.appName,
    };
  }, [data]);

  useEffect(() => {
    document.title = `${branding.appName} — Panel Admin`;
  }, [branding.appName]);

  const setBrandingData = useCallback(
    (next: PublicSystemSettingsResponse) => {
      queryClient.setQueryData(SYSTEM_BRANDING_QUERY_KEY, next);
    },
    [queryClient],
  );

  const invalidateBranding = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: SYSTEM_BRANDING_QUERY_KEY });
  }, [queryClient]);

  const value = useMemo<BrandingContextValue>(
    () => ({
      branding,
      updatedAt: data?.updatedAt ?? null,
      isLoading,
      setBrandingData,
      invalidateBranding,
    }),
    [branding, data?.updatedAt, isLoading, setBrandingData, invalidateBranding],
  );

  return (
    <BrandingContext.Provider value={value}>
      {children}
    </BrandingContext.Provider>
  );
}

export function useBranding(): BrandingContextValue {
  const context = useContext(BrandingContext);
  if (!context) {
    throw new Error('useBranding debe utilizarse dentro de BrandingProvider');
  }
  return context;
}
