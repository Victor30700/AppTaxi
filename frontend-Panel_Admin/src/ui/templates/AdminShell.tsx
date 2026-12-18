import { useEffect, useRef, useState } from 'react';
import {
  Building2,
  CalendarClock,
  CarFront,
  Check,
  ChevronDown,
  Globe2,
  Handshake,
  History,
  LayoutGrid,
  LogOut,
  MapPinned,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Radio,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useBranch } from '../../context/BranchContext';
import { useBranding } from '../../context/BrandingContext';
import { cn } from '../../lib/cn';
import { formatRoleLabel } from '../../lib/formatters';
import { Avatar } from '../atoms/Avatar';
import { BrandMark } from '../atoms/BrandMark';
import { ThemeToggleButton } from '../molecules/ThemeToggleButton';

const SIDEBAR_STORAGE_KEY = 'taxiapp_sidebar_pinned';

const ACTIVE_NAV: ReadonlyArray<{
  to: string;
  label: string;
  icon: typeof LayoutGrid;
  end: boolean;
  adminOnly?: boolean;
}> = [
  { to: '/', label: 'Menú principal', icon: LayoutGrid, end: true },
  { to: '/branches', label: 'Sucursales', icon: Building2, end: false },
  { to: '/drivers', label: 'Conductores', icon: Users, end: false },
  { to: '/partners', label: 'Socios', icon: Handshake, end: false },
  { to: '/vehicles', label: 'Vehículos', icon: CarFront, end: false },
  { to: '/mobile-units', label: 'Móviles', icon: Radio, end: false },
  { to: '/shifts', label: 'Turnos', icon: CalendarClock, end: false },
  { to: '/kardex', label: 'Kardex', icon: History, end: false },
  { to: '/zones', label: 'Zonas', icon: MapPinned, end: false },
  {
    to: '/settings',
    label: 'Configuración',
    icon: Settings,
    end: false,
    adminOnly: true,
  },
];

function getInitialPinnedState(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

/**
 * Shell autenticado Bento Editorial:
 * - Rail lateral obsidiana con expansión fluida al pasar el cursor o fijar.
 * - Topbar minimalista: selector de sucursal + alternador de tema Claro/Oscuro.
 */
export function AdminShell() {
  const { user, branch, logout } = useAuth();
  const { branding } = useBranding();
  const {
    branches,
    selectedBranch,
    selectedBranchId,
    canSwitchBranch,
    setSelectedBranchId,
  } = useBranch();
  const navigate = useNavigate();
  const location = useLocation();
  const visibleNav = ACTIVE_NAV.filter(
    (item) => !item.adminOnly || user?.role === 'ADMIN',
  );
  const hideBranchSelector =
    location.pathname.startsWith('/profile') ||
    location.pathname.startsWith('/drivers/') ||
    location.pathname.startsWith('/vehicles/') ||
    location.pathname.startsWith('/mobile-units/') ||
    location.pathname.startsWith('/kardex/vehicles/') ||
    location.pathname.startsWith('/kardex/drivers/');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const workspaceMenuRef = useRef<HTMLDivElement | null>(null);
  const [isPinned, setIsPinned] = useState<boolean>(getInitialPinnedState);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const suppressHoverUntilLeave = useRef<boolean>(false);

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
    navigate('/login', { replace: true });
  };

  const activeBranch = selectedBranch ?? branch;
  const workspaceLabel = activeBranch
    ? `${activeBranch.name} (${activeBranch.departmentCode})`
    : 'Todas las sucursales';

  return (
    <div className="ambient-canvas flex min-h-dvh gap-4 p-3 sm:gap-5 sm:p-5">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-full focus:bg-[var(--action-primary-bg)] focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-[var(--action-primary-ink)] focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]"
      >
        Saltar al contenido principal
      </a>

      {/* Reserva de espacio desktop: solo cambia al fijar/plegar */}
      <div
        className={cn(
          'no-print relative hidden shrink-0 transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:block',
          isPinned ? 'w-[240px]' : 'w-[74px]',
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
            'glass-sidebar fixed left-5 top-5 z-30 flex h-[calc(100dvh-40px)] flex-col rounded-[26px] transition-[width,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
            isExpanded ? 'w-[240px]' : 'w-[74px]',
            isFloatingExpanded && 'shadow-[0_28px_60px_-14px_rgba(0,0,0,0.65)]',
          )}
        >
          <div className="flex h-full w-full flex-col justify-between overflow-hidden px-[14px] py-5">
            {/* Marca + Botón fijar/plegar */}
            <div className="flex items-center gap-2">
              <Link
                to="/"
                title={branding.appName}
                aria-label="Ir al inicio"
                className="flex min-w-0 flex-1 items-center gap-2.5 rounded-[14px] transition-opacity hover:opacity-90"
              >
                <div className="flex h-11 w-[46px] shrink-0 items-center justify-center">
                  <BrandMark
                    size="sm"
                    variant="inverted"
                    logoUrl={branding.logoUrl}
                    alt={branding.appName}
                  />
                </div>
                <div
                  className={cn(
                    'min-w-0 overflow-hidden whitespace-nowrap transition-[opacity,transform] duration-200',
                    isExpanded
                      ? 'translate-x-0 opacity-100'
                      : 'pointer-events-none -translate-x-2 opacity-0',
                  )}
                >
                  <span className="block truncate text-[14.5px] font-bold tracking-[-0.02em] text-white">
                    {branding.appName}
                  </span>
                  <span className="block text-[11px] text-zinc-400">
                    Panel Admin
                  </span>
                </div>
              </Link>

              <button
                type="button"
                onClick={handleToggleSidebar}
                aria-pressed={isPinned}
                aria-label={
                  isPinned
                    ? 'Plegar menú lateral'
                    : 'Fijar menú lateral desplegado'
                }
                title={isPinned ? 'Plegar menú' : 'Fijar menú'}
                tabIndex={isExpanded ? 0 : -1}
                className={cn(
                  'flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] border transition-[opacity,transform,background-color,color,border-color] duration-200 active:scale-[0.95] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] cursor-pointer',
                  isExpanded
                    ? 'translate-x-0 opacity-100'
                    : 'pointer-events-none -translate-x-2 opacity-0',
                  isPinned
                    ? 'border-[var(--badge-warning-border)] bg-[var(--accent-forest)] text-[var(--accent-lime)] hover:brightness-110'
                    : 'border-white/10 bg-white/[0.05] text-zinc-400 hover:border-white/20 hover:bg-white/[0.12] hover:text-white',
                )}
              >
                {isPinned ? (
                  <PanelLeftClose
                    className="h-[17px] w-[17px]"
                    strokeWidth={1.85}
                    aria-hidden="true"
                  />
                ) : (
                  <PanelLeftOpen
                    className="h-[17px] w-[17px]"
                    strokeWidth={1.85}
                    aria-hidden="true"
                  />
                )}
              </button>
            </div>

            {/* Navegación principal */}
            <nav className="flex flex-col gap-1.5">
              {visibleNav.map(({ to, label, icon: Icon, end }) => (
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
                        : 'text-zinc-400 hover:bg-white/[0.08] hover:text-white font-medium',
                    )
                  }
                >
                  <span className="flex h-11 w-[46px] shrink-0 items-center justify-center">
                    <Icon className="h-[19px] w-[19px]" strokeWidth={1.85} />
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
                className="flex h-11 w-full items-center rounded-[14px] text-white/90 transition-colors hover:bg-white/[0.08] active:scale-[0.98]"
              >
                <span className="flex h-11 w-[46px] shrink-0 items-center justify-center">
                  <Avatar src={user?.avatarUrl} name={user?.fullName} size="sm" />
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
                  <span className="block truncate text-[11px] leading-tight text-zinc-400">
                    {user ? formatRoleLabel(user.role) : ''}
                  </span>
                </span>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                title={!isExpanded ? 'Cerrar sesión' : undefined}
                aria-label="Cerrar sesión"
                className="flex h-10 w-full items-center rounded-[12px] text-zinc-400 transition-colors hover:bg-red-500/15 hover:text-red-300 active:scale-[0.98] cursor-pointer"
              >
                <span className="flex h-10 w-[46px] shrink-0 items-center justify-center">
                  <LogOut className="h-[18px] w-[18px]" strokeWidth={1.8} />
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
                <div className="flex items-center gap-2.5">
                  <BrandMark
                    size="sm"
                    variant="inverted"
                    logoUrl={branding.logoUrl}
                    alt={branding.appName}
                  />
                  <div>
                    <span className="block text-sm font-bold leading-tight text-white">
                      {branding.appName}
                    </span>
                    <span className="block text-[11px] text-zinc-400">
                      Panel Admin
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Cerrar menú"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="mt-6 flex flex-col gap-1.5">
                {visibleNav.map(({ to, label, icon: Icon, end }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-[14px] px-3.5 py-2.5 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-[var(--accent-lime)] text-[var(--accent-lime-ink)] font-semibold'
                          : 'text-zinc-300 hover:bg-white/10 hover:text-white',
                      )
                    }
                  >
                    <Icon className="h-4 w-4" strokeWidth={1.85} />
                    <span>{label}</span>
                  </NavLink>
                ))}
              </nav>
            </div>

            <div className="flex flex-col gap-3 border-t border-white/10 pt-4">
              <Link
                to="/profile"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 rounded-[14px] p-2 hover:bg-white/10"
              >
                <Avatar src={user?.avatarUrl} name={user?.fullName} size="sm" />
                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-semibold text-white">
                    {user?.fullName}
                  </span>
                  <span className="block truncate text-[11px] text-zinc-400">
                    {user ? formatRoleLabel(user.role) : ''}
                  </span>
                </span>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center justify-center gap-2 rounded-full border border-red-400/25 bg-red-500/15 px-4 py-2.5 text-sm font-medium text-red-200 hover:bg-red-500/25 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Cerrar sesión</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Contenido principal */}
      <div className="mx-auto flex min-w-0 w-full max-w-[1920px] flex-1 flex-col gap-5 sm:gap-6">
        {/* Topbar Bento: selector de sucursal destacado y responsivo + modo claro/oscuro */}
        <header
          className={cn(
            'no-print flex items-center justify-between gap-2.5 sm:gap-3',
            !hideBranchSelector &&
              'rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-2 shadow-[var(--glass-shadow)] sm:px-3.5 sm:py-2.5',
          )}
        >
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menú"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-card)] sm:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" strokeWidth={1.85} />
            </button>

            {!hideBranchSelector && (
              <div
                ref={workspaceMenuRef}
                className="relative min-w-0 flex-1 sm:flex-initial"
              >
                {canSwitchBranch ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setWorkspaceMenuOpen((prev) => !prev)}
                      aria-expanded={workspaceMenuOpen}
                      aria-haspopup="listbox"
                      aria-label={`Sucursal activa: ${workspaceLabel}. Cambiar sucursal`}
                      className={cn(
                        'group inline-flex h-11 w-full max-w-full items-center gap-2.5 rounded-[15px] border px-2.5 pr-3 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] sm:w-auto sm:min-w-[260px] sm:max-w-[360px] cursor-pointer',
                        workspaceMenuOpen
                          ? 'border-[var(--action-primary-bg)] bg-[var(--bg-surface-muted)] ring-2 ring-[var(--focus-ring)]'
                          : 'border-[var(--border-strong)] bg-[var(--bg-surface-muted)] hover:border-[var(--action-primary-bg)] hover:bg-[var(--bg-card)]',
                      )}
                    >
                      <span
                        className={cn(
                          'flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px]',
                          activeBranch
                            ? 'bg-[var(--accent-lime)] text-[var(--accent-lime-ink)]'
                            : 'bg-[var(--action-primary-bg)] text-[var(--action-primary-ink)]',
                        )}
                      >
                        {activeBranch ? (
                          <Building2 className="h-4 w-4" strokeWidth={2.1} aria-hidden="true" />
                        ) : (
                          <Globe2 className="h-4 w-4" strokeWidth={2.1} aria-hidden="true" />
                        )}
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block text-[10px] font-semibold uppercase leading-none tracking-wider text-[var(--text-tertiary)]">
                          Sucursal activa
                        </span>
                        <span className="mt-0.5 block truncate text-[13.5px] font-bold leading-tight text-[var(--text-primary)]">
                          {workspaceLabel}
                        </span>
                      </span>

                      <span className="hidden rounded-full bg-[var(--bg-card)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)] border border-[var(--border-subtle)] sm:inline-block">
                        Cambiar
                      </span>
                      <ChevronDown
                        className={cn(
                          'h-4 w-4 shrink-0 text-[var(--text-secondary)] transition-transform duration-200',
                          workspaceMenuOpen && 'rotate-180',
                        )}
                        strokeWidth={2}
                      />
                    </button>

                    {workspaceMenuOpen && (
                      <div
                        role="listbox"
                        aria-label="Seleccionar sucursal"
                        className="bento-card absolute left-0 top-full z-40 mt-2 w-[min(calc(100vw-2rem),21rem)] overflow-hidden rounded-[20px] p-1.5 shadow-[var(--modal-shadow)]"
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
                            'flex w-full items-center justify-between gap-2 rounded-[13px] px-3 py-2.5 text-left text-xs font-medium transition-colors cursor-pointer',
                            selectedBranchId === null
                              ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-ink)] font-semibold'
                              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]',
                          )}
                        >
                          <span className="flex items-center gap-2">
                            <Globe2 className="h-4 w-4" />
                            <span>Todas las sucursales</span>
                          </span>
                          {selectedBranchId === null && (
                            <Check className="h-3.5 w-3.5" />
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
                                  'flex w-full items-center justify-between gap-2 rounded-[13px] px-3 py-2 text-left text-xs transition-colors cursor-pointer',
                                  isCurrent
                                    ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-ink)] font-semibold'
                                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]',
                                )}
                              >
                                <span className="flex items-center gap-2 truncate">
                                  <span
                                    className={cn(
                                      'tabular-nums rounded-md px-1.5 py-0.5 text-[10px] font-bold',
                                      isCurrent
                                        ? 'bg-white/15 text-[var(--action-primary-ink)]'
                                        : 'bg-[var(--status-neutral-bg)] text-[var(--text-primary)]',
                                    )}
                                  >
                                    {item.departmentCode}
                                  </span>
                                  <span className="truncate">{item.name}</span>
                                </span>
                                {isCurrent && (
                                  <Check className="h-3.5 w-3.5 shrink-0" />
                                )}
                              </button>
                            );
                          })}
                        </div>

                        <div className="mt-1 border-t border-[var(--border-subtle)] pt-1">
                          <Link
                            to="/branches"
                            onClick={() => setWorkspaceMenuOpen(false)}
                            className="flex w-full items-center justify-center gap-1.5 rounded-[12px] px-3 py-2 text-xs font-semibold text-[var(--accent-periwinkle)] hover:bg-[var(--accent-periwinkle-soft)]"
                          >
                            <Building2 className="h-3.5 w-3.5" />
                            <span>Gestionar sucursales</span>
                          </Link>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="inline-flex h-11 max-w-full items-center gap-2.5 rounded-[15px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-2.5 pr-4">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[var(--accent-lime)] text-[var(--accent-lime-ink)]">
                      <Building2 className="h-4 w-4" strokeWidth={2.1} aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[10px] font-semibold uppercase leading-none tracking-wider text-[var(--text-tertiary)]">
                        Sucursal
                      </span>
                      <span className="mt-0.5 block truncate text-[13.5px] font-bold leading-tight text-[var(--text-primary)]">
                        {workspaceLabel}
                      </span>
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          <ThemeToggleButton showLabel />
        </header>

        <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 focus:outline-none">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
