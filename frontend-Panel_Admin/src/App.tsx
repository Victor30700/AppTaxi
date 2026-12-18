import { lazy, Suspense, useEffect, useRef } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  XCircle,
} from 'lucide-react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ProtectedRoute } from './components/guards/ProtectedRoute';
import { PublicOnlyRoute } from './components/guards/PublicOnlyRoute';
import { AdminShell } from './ui';
import { useTheme } from './context/ThemeContext';

const LoginPage = lazy(() =>
  import('./features/auth/pages/LoginPage').then((m) => ({
    default: m.LoginPage,
  })),
);
const ProfilePage = lazy(() =>
  import('./features/auth/pages/ProfilePage').then((m) => ({
    default: m.ProfilePage,
  })),
);
const HomePage = lazy(() =>
  import('./features/dashboard/pages/HomePage').then((m) => ({
    default: m.HomePage,
  })),
);
const BranchesPage = lazy(() =>
  import('./features/branches/pages/BranchesPage').then((m) => ({
    default: m.BranchesPage,
  })),
);
const DriversListPage = lazy(() =>
  import('./features/drivers/pages/DriversListPage').then((m) => ({
    default: m.DriversListPage,
  })),
);
const DriverFormPage = lazy(() =>
  import('./features/drivers/pages/DriverFormPage').then((m) => ({
    default: m.DriverFormPage,
  })),
);
const DriverDetailPage = lazy(() =>
  import('./features/drivers/pages/DriverDetailPage').then((m) => ({
    default: m.DriverDetailPage,
  })),
);
const PartnersListPage = lazy(() =>
  import('./features/partners/pages/PartnersListPage').then((m) => ({
    default: m.PartnersListPage,
  })),
);
const VehiclesListPage = lazy(() =>
  import('./features/vehicles/pages/VehiclesListPage').then((m) => ({
    default: m.VehiclesListPage,
  })),
);
const VehicleFormPage = lazy(() =>
  import('./features/vehicles/pages/VehicleFormPage').then((m) => ({
    default: m.VehicleFormPage,
  })),
);
const VehicleDetailPage = lazy(() =>
  import('./features/vehicles/pages/VehicleDetailPage').then((m) => ({
    default: m.VehicleDetailPage,
  })),
);
const MobileUnitsListPage = lazy(() =>
  import('./features/mobile-units/pages/MobileUnitsListPage').then((m) => ({
    default: m.MobileUnitsListPage,
  })),
);
const MobileUnitFormPage = lazy(() =>
  import('./features/mobile-units/pages/MobileUnitFormPage').then((m) => ({
    default: m.MobileUnitFormPage,
  })),
);
const MobileUnitDetailPage = lazy(() =>
  import('./features/mobile-units/pages/MobileUnitDetailPage').then((m) => ({
    default: m.MobileUnitDetailPage,
  })),
);
const ZonesPage = lazy(() =>
  import('./features/zones/pages/ZonesPage').then((m) => ({
    default: m.ZonesPage,
  })),
);
const VehicleKardexListPage = lazy(() =>
  import('./features/kardex/pages/VehicleKardexListPage').then((m) => ({
    default: m.VehicleKardexListPage,
  })),
);
const VehicleKardexDetailPage = lazy(() =>
  import('./features/kardex/pages/VehicleKardexDetailPage').then((m) => ({
    default: m.VehicleKardexDetailPage,
  })),
);
const DriverKardexListPage = lazy(() =>
  import('./features/kardex/pages/DriverKardexListPage').then((m) => ({
    default: m.DriverKardexListPage,
  })),
);
const DriverKardexDetailPage = lazy(() =>
  import('./features/kardex/pages/DriverKardexDetailPage').then((m) => ({
    default: m.DriverKardexDetailPage,
  })),
);
const ShiftsPage = lazy(() =>
  import('./features/shifts/pages/ShiftsPage').then((m) => ({
    default: m.ShiftsPage,
  })),
);
const SystemSettingsPage = lazy(() =>
  import('./features/system-settings/pages/SystemSettingsPage').then((m) => ({
    default: m.SystemSettingsPage,
  })),
);

function RouteFallback() {
  return (
    <div className="flex min-h-[45vh] items-center justify-center p-6">
      <div className="glass-pill inline-flex items-center gap-2.5 rounded-full px-5 py-2.5 text-xs font-medium text-[var(--text-secondary)]">
        <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-yellow)]" />
        <span>Cargando módulo...</span>
      </div>
    </div>
  );
}

export default function App() {
  const { theme } = useTheme();
  const toasterLayerRef = useRef<HTMLDivElement | null>(null);

  // Promueve el contenedor de Sonner al top-layer solo cuando aparece un toast nuevo
  // para quedar encima de <dialog> sin re-dispararse al hacer hover sobre el toast.
  useEffect(() => {
    const el = toasterLayerRef.current;
    if (!el || typeof el.showPopover !== 'function') return;

    let prevToastCount = 0;

    const promoteToTopLayer = () => {
      try {
        if (el.matches(':popover-open')) {
          el.hidePopover();
        }
        el.showPopover();
      } catch {
        // Ignora si el elemento no está conectado al DOM
      }
    };

    const observer = new MutationObserver(() => {
      const currentCount = el.querySelectorAll('[data-sonner-toast]').length;
      if (currentCount > prevToastCount) {
        promoteToTopLayer();
      } else if (currentCount === 0 && el.matches(':popover-open')) {
        try {
          el.hidePopover();
        } catch {
          // Ignora
        }
      }
      prevToastCount = currentCount;
    });

    observer.observe(el, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          {/* Rutas públicas (solo sin sesión) */}
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<LoginPage />} />
          </Route>

          {/* Rutas protegidas del Panel Administrativo */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AdminShell />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/branches" element={<BranchesPage />} />
              <Route path="/drivers" element={<DriversListPage />} />
              <Route path="/drivers/new" element={<DriverFormPage />} />
              <Route path="/drivers/:id" element={<DriverDetailPage />} />
              <Route path="/drivers/:id/edit" element={<DriverFormPage />} />
              <Route path="/partners" element={<PartnersListPage />} />
              <Route path="/vehicles" element={<VehiclesListPage />} />
              <Route path="/vehicles/new" element={<VehicleFormPage />} />
              <Route path="/vehicles/:id" element={<VehicleDetailPage />} />
              <Route path="/vehicles/:id/edit" element={<VehicleFormPage />} />
              <Route path="/mobile-units" element={<MobileUnitsListPage />} />
              <Route path="/mobile-units/new" element={<MobileUnitFormPage />} />
              <Route path="/mobile-units/:id" element={<MobileUnitDetailPage />} />
              <Route
                path="/mobile-units/:id/edit"
                element={<MobileUnitFormPage />}
              />
              <Route path="/zones" element={<ZonesPage />} />
              <Route path="/shifts" element={<ShiftsPage />} />
              <Route
                path="/kardex"
                element={<Navigate to="/kardex/vehicles" replace />}
              />
              <Route
                path="/kardex/vehicles"
                element={<VehicleKardexListPage />}
              />
              <Route
                path="/kardex/vehicles/:plate"
                element={<VehicleKardexDetailPage />}
              />
              <Route
                path="/kardex/drivers"
                element={<DriverKardexListPage />}
              />
              <Route
                path="/kardex/drivers/by-ci"
                element={<DriverKardexDetailPage />}
              />
              <Route
                path="/kardex/drivers/:driverId"
                element={<DriverKardexDetailPage />}
              />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/settings" element={<SystemSettingsPage />} />
            </Route>
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>

      <div
        ref={toasterLayerRef}
        popover="manual"
        className="apptaxi-toast-layer"
      >
        <Toaster
          position="top-center"
          theme={theme}
          closeButton={false}
          visibleToasts={1}
          gap={8}
          offset={18}
          duration={3200}
          icons={{
            success: (
              <span className="apptaxi-toast-icon apptaxi-toast-icon--success">
                <CheckCircle2 className="h-4 w-4" strokeWidth={2.2} />
              </span>
            ),
            error: (
              <span className="apptaxi-toast-icon apptaxi-toast-icon--error">
                <XCircle className="h-4 w-4" strokeWidth={2.2} />
              </span>
            ),
            warning: (
              <span className="apptaxi-toast-icon apptaxi-toast-icon--warning">
                <AlertTriangle className="h-4 w-4" strokeWidth={2.2} />
              </span>
            ),
            info: (
              <span className="apptaxi-toast-icon apptaxi-toast-icon--info">
                <Info className="h-4 w-4" strokeWidth={2.2} />
              </span>
            ),
            loading: (
              <span className="apptaxi-toast-icon apptaxi-toast-icon--info">
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.2} />
              </span>
            ),
          }}
          toastOptions={{
            unstyled: true,
            classNames: {
              toast: 'apptaxi-toast',
              title: 'apptaxi-toast-title',
              description: 'apptaxi-toast-description',
              closeButton: 'apptaxi-toast-close',
              actionButton: 'apptaxi-toast-action',
              cancelButton: 'apptaxi-toast-cancel',
            },
          }}
        />
      </div>
    </>
  );
}
