import { useQuery } from '@tanstack/react-query';
import { authApi } from '../api/auth.api';

/**
 * Consulta en vivo GET /api/v1/health para mostrar el estado real del backend y PostgreSQL.
 */
export function useHealthQuery() {
  return useQuery({
    queryKey: ['system-health'],
    queryFn: () => authApi.getHealth(),
    retry: 1,
    refetchInterval: 60_000,
    staleTime: 30_000,
  });
}
