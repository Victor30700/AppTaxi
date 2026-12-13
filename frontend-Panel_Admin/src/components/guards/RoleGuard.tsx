import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import type { UserRole } from '../../types/auth.types';

interface RoleGuardProps {
  allowedRoles: UserRole[];
  redirectTo?: string;
}

/**
 * Restringe subrutas a roles específicos (ej. vistas exclusivas de ADMIN).
 */
export function RoleGuard({
  allowedRoles,
  redirectTo = '/',
}: RoleGuardProps) {
  const { user } = useAuth();

  if (!user || !allowedRoles.includes(user.role)) {
    return <Navigate to={redirectTo} replace />;
  }

  return <Outlet />;
}
