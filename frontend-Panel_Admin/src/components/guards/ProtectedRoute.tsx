import { Loader2 } from 'lucide-react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useBranding } from '../../context/BrandingContext';
import { BrandMark } from '../../ui';

function SessionLoadingScreen() {
  const { branding } = useBranding();
  return (
    <div className="ambient-canvas flex min-h-screen items-center justify-center p-6">
      <div className="glass-panel-elevated flex flex-col items-center gap-4 rounded-[20px] px-8 py-7">
        <BrandMark
          size="md"
          logoUrl={branding.logoUrl}
          alt={branding.appName}
        />
        <div className="flex items-center gap-2 text-sm font-medium text-[var(--text-secondary)]">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-yellow)]" />
          <span>Verificando sesión...</span>
        </div>
      </div>
    </div>
  );
}

/**
 * Protege rutas privadas exigiendo sesión válida de administrador.
 */
export function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <SessionLoadingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}
