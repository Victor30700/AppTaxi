import { useEffect, useRef, useState } from 'react';
import {
  Building2,
  CarFront,
  Check,
  ChevronDown,
  Globe2,
  Handshake,
  LayoutGrid,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Radio,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { env } from '../../config/env';
import { useAuth } from '../../context/AuthContext';
import { useBranch } from '../../context/BranchContext';
import { useHealthQuery } from '../../features/auth/hooks/useHealthQuery';
import { cn } from '../../lib/cn';
import { formatRoleLabel, getInitials } from '../../lib/formatters';
import { Badge, ThemeToggleButton } from '../ui';
import { BrandMark } from '../ui/BrandMark';
import { GlobalSearchBar } from './GlobalSearchBar';

const SIDEBAR_STORAGE_KEY = 'taxiapp_sidebar_pinned';

const ACTIVE_NAV = [
  { to: '/', label: 'Menú principal', icon: LayoutGrid, end: true },
  { to: '/branches', label: 'Sucursales', icon: Building2, end: false },
  { to: '/drivers', label: 'Conductores', icon: Users, end: false },
  { to: '/partners', label: 'Socios', icon: Handshake, end: false },
  { to: '/vehicles', label: 'Vehículos', icon: CarFront, end: false },
  { to: '/mobile-units', label: 'Móviles', icon: Radio, end: false },
  { to: '/profile', label: 'Mi perfil', icon: UserCircle2, end: false },
] as const;

function getInitialPinnedState(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

/**
 * Shell autenticado estilo Apple Frosted Glass:
 * - Rail lateral flotante que se despliega suavemente al acercar el ratón (sin empujar el contenido).
 * - Botón dedicado en el borde del sidebar para fijar desplegado o plegar manualmente.
 */
export function AdminLayout() {
  const { user, branch, logout } = useAuth();
  const {
    branches,
    selectedBranch,
    selectedBranchId,
    canSwitchBranch,
    setSelectedBranchId,
  } = useBranch();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const workspaceMenuRef = useRef<HTMLDivElement | null>(null);
  const [isPinned, setIsPinned] = useState<boolean>(getInitialPinnedState);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const suppressHoverUntilLeave = useRef<boolean>(false);
  const { data: health, isLoading: healthLoading } = useHealthQuery();

  useEffect(() => {
    if (!workspaceMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        workspaceMenuRef.current &&
        !workspaceMenuRef.current.contains(event.target as Node)
      ) {
        setWorkspaceMenuOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setWorkspaceMenuOpen(false);
    };
    window.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [workspaceMenuOpen]);

  const isExpanded = isPinned || isHovered;
  const isFloatingExpanded = !isPinned && isHovered;

  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(isPinned));
    } catch {
      // Ignora restricciones de almacenamiento local
    }
  }, [isPinned]);

  const handleToggleSidebar = () => {
    if (isPinned) {
      suppressHoverUntilLeave.current = true;
      setIsPinned(false);
      setIsHovered(false);
    } else {
      suppressHoverUntilLeave.current = false;
      setIsPinned(true);
    }
  };

  const handleSidebarMouseEnter = () => {
    if (suppressHoverUntilLeave.current) return;
    setIsHovered(true);
  };

  const handleSidebarMouseLeave = () => {
    suppressHoverUntilLeave.current = false;
    setIsHovered(false);
  };

  const handleLogout = () => {
    logout();
    toast.info('Sesión cerrada.');
    navigate('/login', { replace: true });
  };

  const apiHealthy = Boolean(health?.status === 'ok' && health.database.connected);
  const activeBranch = selectedBranch ?? branch;
  const workspaceLabel = activeBranch
    ? `${activeBranch.name} (${activeBranch.departmentCode})`
    : 'Todas las sucursales · Global';

  return (
    <div className="ambient-canvas flex min-h-screen gap-4 p-3 sm:gap-6 sm:p-5">
      {/* Reserva de espacio desktop: solo cambia cuando el usuario fija/pliega con el botón (evita saltos en hover) */}
      <div
        className={cn(
          'no-print relative hidden shrink-0 transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:block',
          isPinned ? 'w-[248px]' : 'w-[74px]',
        )}
      >
        <aside
          aria-label="Navegación principal"
          onMouseEnter={handleSidebarMouseEnter}
          onMouseLeave={handleSidebarMouseLeave}
          onFocusCapture={() => {
            if (!suppressHoverUntilLeave.current) setIsHovered(true);
          }}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
              setIsHovered(false);
            }
          }}
          className={cn(
            'glass-sidebar fixed left-5 top-5 z-30 flex h-[calc(100vh-40px)] flex-col rounded-[24px] transition-[width,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
            isExpanded ? 'w-[248px]' : 'w-[74px]',
            isFloatingExpanded && 'shadow-[0_28px_60px_-14px_rgba(0,0,0,0.88)]',
          )}
        >
          {/* Contenido interno con clip suave para evitar desbordes durante la animación */}
          <div className="flex h-full w-full flex-col justify-between overflow-hidden px-[15px] py-5">
            {/* Cabecera / Marca + Botón fijo (no se mueve al hacer hover) */}
            <div className="flex flex-col gap-3">
              <Link
                to="/"
                title={env.appName}
                aria-label="Ir al inicio"
                className="flex items-center gap-3 rounded-[14px] transition-opacity hover:opacity-90"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center">
                  <BrandMark size="sm" />
                </div>
                <div
                  className={cn(
                    'min-w-0 overflow-hidden whitespace-nowrap transition-[opacity,transform] duration-200',
                    isExpanded
                      ? 'translate-x-0 opacity-100'
                      : 'pointer-events-none -translate-x-2 opacity-0',
                  )}
                >
                  <span className="block truncate text-[14px] font-bold tracking-[-0.015em] text-white">
                    {env.appName}
                  </span>
                  <span className="block text-[11px] text-white/50">
                    {isPinned ? 'Menú fijado' : 'Panel Admin'}
                  </span>
                </div>
              </Link>

              <button
                type="button"
                onClick={handleToggleSidebar}
                aria-expanded={isExpanded}
                aria-label={
                  isPinned
                    ? 'Plegar menú lateral'
                    : 'Fijar menú lateral desplegado'
                }
                title={
                  isPinned
                    ? 'Plegar menú lateral'
                    : 'Fijar menú lateral desplegado'
                }
                className={cn(
                  'flex h-11 w-full items-center rounded-[12px] border transition-[transform,background-color,color,border-color] duration-150 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] cursor-pointer',
                  isPinned
                    ? 'border-[var(--brand-yellow)]/30 bg-[var(--brand-yellow)]/14 text-[var(--brand-yellow)] hover:bg-[var(--brand-yellow)]/22'
                    : 'border-white/10 bg-white/[0.05] text-white/80 hover:border-white/20 hover:bg-white/[0.11] hover:text-white',
                )}
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center">
                  {isPinned ? (
                    <PanelLeftClose className="h-[18px] w-[18px]" strokeWidth={1.8} />
                  ) : (
                    <PanelLeftOpen className="h-[18px] w-[18px]" strokeWidth={1.8} />
                  )}
                </span>
                <span
                  className={cn(
                    'pr-3 text-[13px] font-medium whitespace-nowrap transition-[opacity,transform] duration-200',
                    isExpanded
                      ? 'translate-x-0 opacity-100'
                      : 'pointer-events-none -translate-x-2 opacity-0',
                  )}
                >
                  {isPinned ? 'Plegar menú' : 'Fijar menú'}
                </span>
              </button>
            </div>

            {/* Navegación */}
            <nav className="flex flex-col gap-2">
              {ACTIVE_NAV.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  title={!isExpanded ? label : undefined}
                  aria-label={label}
                  className={({ isActive }) =>
                    cn(
                      'flex h-11 w-full items-center rounded-[14px] transition-[transform,background-color,color,box-shadow] duration-150 active:scale-[0.98]',
                      isActive
                        ? 'bg-[var(--sidebar-active-bg)] text-[var(--sidebar-active-ink)] shadow-[var(--sidebar-active-shadow)] font-semibold'
                        : 'text-[var(--text-sidebar-muted)] hover:bg-[var(--sidebar-item-hover)] hover:text-white font-medium',
                    )
                  }
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center">
                    <Icon className="h-[19px] w-[19px]" strokeWidth={1.75} />
                  </span>
                  <span
                    className={cn(
                      'pr-3 text-[13.5px] whitespace-nowrap transition-[opacity,transform] duration-200',
                      isExpanded
                        ? 'translate-x-0 opacity-100'
                        : 'pointer-events-none -translate-x-2 opacity-0',
                    )}
                  >
                    {label}
                  </span>
                </NavLink>
              ))}
            </nav>

            {/* Pie: Perfil + Cerrar sesión */}
            <div className="flex flex-col gap-2 border-t border-white/10 pt-3">
              <Link
                to="/profile"
                title={!isExpanded ? (user?.fullName ?? 'Mi perfil') : undefined}
                aria-label="Ir a mi perfil"
                className="flex h-11 w-full items-center rounded-[14px] text-white/85 transition-colors hover:bg-[var(--sidebar-item-hover)] active:scale-[0.98]"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center">
                  <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-white/20 bg-gradient-to-br from-amber-300 to-amber-500 text-xs font-bold text-[#111311]">
                    {user?.avatarUrl ? (
                      <img
                        src={user.avatarUrl}
                        alt={user.fullName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      getInitials(user?.fullName)
                    )}
                  </span>
                </span>
                <span
                  className={cn(
                    'min-w-0 pr-3 text-left whitespace-nowrap transition-[opacity,transform] duration-200',
                    isExpanded
                      ? 'translate-x-0 opacity-100'
                      : 'pointer-events-none -translate-x-2 opacity-0',
                  )}
                >
                  <span className="block truncate text-[13px] font-semibold leading-tight text-white">
                    {user?.fullName}
                  </span>
                  <span className="block truncate text-[11px] leading-tight text-white/50">
                    {user ? formatRoleLabel(user.role) : ''}
                  </span>
                </span>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                title={!isExpanded ? 'Cerrar sesión' : undefined}
                aria-label="Cerrar sesión"
                className="flex h-10 w-full items-center rounded-[12px] text-[var(--text-sidebar-muted)] transition-colors hover:bg-red-500/15 hover:text-red-300 active:scale-[0.98] cursor-pointer"
              >
                <span className="flex h-10 w-11 shrink-0 items-center justify-center">
                  <LogOut className="h-[18px] w-[18px]" strokeWidth={1.75} />
                </span>
                <span
                  className={cn(
                    'pr-3 text-[13px] font-medium whitespace-nowrap transition-[opacity,transform] duration-200',
                    isExpanded
                      ? 'translate-x-0 opacity-100'
                      : 'pointer-events-none -translate-x-2 opacity-0',
                  )}
                >
                  Cerrar sesión
                </span>
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Drawer móvil */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex sm:hidden">
          <div
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
          />
          <aside className="glass-sidebar relative z-10 flex h-full w-72 flex-col justify-between p-5 text-white">
            <div>
              <div className="flex items-center justify-between">
                <GlobalSearchBar />

          <div className="flex items-center gap-2.5">
                  <BrandMark size="sm" />
                  <span className="text-sm font-bold">{env.appName}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Cerrar menú"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-white/70 hover:bg-white/10"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="mt-6 flex flex-col gap-1.5">
                {ACTIVE_NAV.map(({ to, label, icon: Icon, end }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-[12px] px-3.5 py-2.5 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-[var(--brand-yellow)] text-[#111311] font-semibold'
                          : 'text-white/75 hover:bg-white/10 hover:text-white',
                      )
                    }
                  >
                    <Icon className="h-4 w-4" strokeWidth={1.75} />
                    <span>{label}</span>
                  </NavLink>
                ))}
              </nav>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center justify-center gap-2 rounded-[12px] border border-red-400/25 bg-red-500/15 px-4 py-2.5 text-sm font-medium text-red-200 hover:bg-red-500/25 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>Cerrar sesión</span>
            </button>
          </aside>
        </div>
      )}

      {/* Contenido principal */}
      <div className="mx-auto flex w-full max-w-[1320px] flex-1 flex-col gap-6">
        <header className="no-print flex flex-wrap items-center justify-between gap-4 pt-1">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menú"
              className="glass-pill flex h-10 w-10 items-center justify-center rounded-[12px] text-[var(--text-primary)] sm:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" strokeWidth={1.75} />
            </button>
            <div ref={workspaceMenuRef} className="relative">
              <span className="block text-[11px] font-medium text-[var(--text-tertiary)]">
                Espacio de trabajo
              </span>
              {canSwitchBranch ? (
                <>
                  <button
                    type="button"
                    onClick={() => setWorkspaceMenuOpen((prev) => !prev)}
                    aria-expanded={workspaceMenuOpen}
                    aria-haspopup="listbox"
                    className="group inline-flex items-center gap-1.5 text-[15px] font-semibold tracking-[-0.01em] text-[var(--text-primary)] transition-opacity hover:opacity-80 cursor-pointer"
                  >
                    <span>{workspaceLabel}</span>
                    <ChevronDown
                      className={cn(
                        'h-4 w-4 text-[var(--text-secondary)] transition-transform duration-200',
                        workspaceMenuOpen && 'rotate-180',
                      )}
                      strokeWidth={1.85}
                    />
                  </button>

                  {workspaceMenuOpen && (
                    <div
                      role="listbox"
                      aria-label="Seleccionar sucursal"
                      className="glass-panel-elevated absolute left-0 top-full z-40 mt-2 w-72 overflow-hidden rounded-[16px] p-1.5"
                    >
                      <button
                        type="button"
                        role="option"
                        aria-selected={selectedBranchId === null}
                        onClick={() => {
                          setSelectedBranchId(null);
                          setWorkspaceMenuOpen(false);
                        }}
                        className={cn(
                          'flex w-full items-center justify-between gap-2 rounded-[11px] px-3 py-2.5 text-left text-xs font-medium transition-colors cursor-pointer',
                          selectedBranchId === null
                            ? 'bg-[var(--brand-yellow)]/15 text-[var(--text-primary)] font-semibold'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--glass-pill-hover)] hover:text-[var(--text-primary)]',
                        )}
                      >
                        <span className="flex items-center gap-2">
                          <Globe2 className="h-4 w-4 text-[var(--brand-yellow)]" />
                          <span>Todas las sucursales (Global)</span>
                        </span>
                        {selectedBranchId === null && (
                          <Check className="h-3.5 w-3.5 text-[var(--brand-yellow)]" />
                        )}
                      </button>

                      {branches.length > 0 && (
                        <div className="my-1 h-px bg-[var(--border-subtle)]" />
                      )}

                      <div className="max-h-60 overflow-y-auto">
                        {branches.map((item) => {
                          const isCurrent = selectedBranchId === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              role="option"
                              aria-selected={isCurrent}
                              onClick={() => {
                                setSelectedBranchId(item.id);
                                setWorkspaceMenuOpen(false);
                              }}
                              className={cn(
                                'flex w-full items-center justify-between gap-2 rounded-[11px] px-3 py-2 text-left text-xs transition-colors cursor-pointer',
                                isCurrent
                                  ? 'bg-[var(--brand-yellow)]/15 text-[var(--text-primary)] font-semibold'
                                  : 'text-[var(--text-secondary)] hover:bg-[var(--glass-pill-hover)] hover:text-[var(--text-primary)]',
                              )}
                            >
                              <span className="flex items-center gap-2 truncate">
                                <span className="tabular-nums rounded-md bg-[var(--status-neutral-bg)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--text-primary)]">
                                  {item.departmentCode}
                                </span>
                                <span className="truncate">{item.name}</span>
                              </span>
                              {isCurrent && (
                                <Check className="h-3.5 w-3.5 shrink-0 text-[var(--brand-yellow)]" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      <div className="mt-1 border-t border-[var(--border-subtle)] pt-1">
                        <Link
                          to="/branches"
                          onClick={() => setWorkspaceMenuOpen(false)}
                          className="flex w-full items-center justify-center gap-1.5 rounded-[10px] px-3 py-2 text-xs font-semibold text-[var(--brand-yellow)] hover:bg-[var(--brand-yellow)]/10"
                        >
                          <Building2 className="h-3.5 w-3.5" />
                          <span>Gestionar sucursales</span>
                        </Link>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <span className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
                  {workspaceLabel}
                </span>
              )}
            </div>
          </div>

          <GlobalSearchBar />

          <div className="flex items-center gap-2.5">
            <div className="hidden md:block">
              <Badge
                variant={
                  healthLoading
                    ? 'warning'
                    : apiHealthy
                      ? 'success'
                      : 'danger'
                }
              >
                {healthLoading
                  ? 'Verificando API'
                  : apiHealthy
                    ? 'API operativa'
                    : 'API desconectada'}
              </Badge>
            </div>

            <ThemeToggleButton showLabel />

            <Link
              to="/profile"
              className="glass-pill flex items-center gap-2.5 rounded-full py-1 pl-1.5 pr-3.5 transition-transform active:scale-[0.98]"
            >
              <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-[var(--brand-yellow)] text-xs font-bold text-[#111311]">
                {user?.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.fullName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  getInitials(user?.fullName)
                )}
              </span>
              <span className="hidden text-left sm:block">
                <span className="block text-[13px] font-semibold leading-tight text-[var(--text-primary)]">
                  {user?.fullName}
                </span>
                <span className="block text-[11px] leading-tight text-[var(--text-secondary)]">
                  {user ? formatRoleLabel(user.role) : ''}
                </span>
              </span>
            </Link>
          </div>
        </header>

        <main className="flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
