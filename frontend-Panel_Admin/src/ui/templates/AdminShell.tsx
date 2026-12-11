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
  MapPinned,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Radio,
  Users,
  X,
} from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { env } from '../../config/env';
import { useAuth } from '../../context/AuthContext';
import { useBranch } from '../../context/BranchContext';
import { cn } from '../../lib/cn';
import { formatRoleLabel } from '../../lib/formatters';
import { Avatar } from '../atoms/Avatar';
import { BrandMark } from '../atoms/BrandMark';
import { ThemeToggleButton } from '../molecules/ThemeToggleButton';

const SIDEBAR_STORAGE_KEY = 'taxiapp_sidebar_pinned';

const ACTIVE_NAV = [
  { to: '/', label: 'Menú principal', icon: LayoutGrid, end: true },
  { to: '/branches', label: 'Sucursales', icon: Building2, end: false },
  { to: '/drivers', label: 'Conductores', icon: Users, end: false },
  { to: '/partners', label: 'Socios', icon: Handshake, end: false },
  { to: '/vehicles', label: 'Vehículos', icon: CarFront, end: false },
  { to: '/mobile-units', label: 'Móviles', icon: Radio, end: false },
  { to: '/zones', label: 'Zonas', icon: MapPinned, end: false },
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
 * Shell autenticado Bento Editorial:
 * - Rail lateral obsidiana con expansión fluida al pasar el cursor o fijar.
 * - Topbar minimalista: selector de sucursal + alternador de tema Claro/Oscuro.
 */
export function AdminShell() {
  const { user, branch, logout } = useAuth();
  const {
    branches,
    selectedBranch,
    selectedBranchId,
    canSwitchBranch,
    setSelectedBranchId,
  } = useBranch();
  const navigate = useNavigate();
  const location = useLocation();
  const hideBranchSelector =
    location.pathname.startsWith('/profile') ||
    location.pathname.startsWith('/drivers/') ||
    location.pathname.startsWith('/vehicles/') ||
    location.pathname.startsWith('/mobile-units/');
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
            {/* Marca + Botón fijar */}
            <div className="flex flex-col gap-3">
              <Link
                to="/"
                title={env.appName}
                aria-label="Ir al inicio"
                className="flex items-center gap-3 rounded-[14px] transition-opacity hover:opacity-90"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center">
                  <BrandMark size="sm" variant="inverted" />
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
                    {env.appName}
                  </span>
                  <span className="block text-[11px] text-zinc-400">
                    Panel Admin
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
                  'flex h-10 w-full items-center rounded-[12px] border transition-[transform,background-color,color,border-color] duration-150 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] cursor-pointer',
                  isPinned
                    ? 'border-[var(--badge-warning-border)] bg-[var(--accent-forest)] text-[var(--accent-lime)] hover:brightness-110'
                    : 'border-white/10 bg-white/[0.05] text-zinc-300 hover:border-white/20 hover:bg-white/[0.1] hover:text-white',
                )}
              >
                <span className="flex h-10 w-[44px] shrink-0 items-center justify-center">
                  {isPinned ? (
                    <PanelLeftClose className="h-[17px] w-[17px]" strokeWidth={1.85} />
                  ) : (
                    <PanelLeftOpen className="h-[17px] w-[17px]" strokeWidth={1.85} />
                  )}
                </span>
                <span
                  className={cn(
                    'pr-3 text-[12.5px] font-medium whitespace-nowrap transition-[opacity,transform] duration-200',
                    isExpanded
                      ? 'translate-x-0 opacity-100'
                      : 'pointer-events-none -translate-x-2 opacity-0',
                  )}
                >
                  {isPinned ? 'Plegar menú' : 'Fijar menú'}
                </span>
              </button>
            </div>

            {/* Navegación principal */}
            <nav className="flex flex-col gap-1.5">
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
                  <BrandMark size="sm" variant="inverted" />
                  <div>
                    <span className="block text-sm font-bold leading-tight text-white">
                      {env.appName}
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
                {ACTIVE_NAV.map(({ to, label, icon: Icon, end }) => (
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
      <div className="mx-auto flex min-w-0 w-full max-w-[1360px] flex-1 flex-col gap-5 sm:gap-6">
        {/* Topbar minimalista: solo selector de sucursal + modo claro/oscuro */}
        <header className="no-print flex items-center justify-between gap-3 pt-0.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menú"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" strokeWidth={1.85} />
            </button>

            {!hideBranchSelector && (
              <div ref={workspaceMenuRef} className="relative min-w-0">
                {canSwitchBranch ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setWorkspaceMenuOpen((prev) => !prev)}
                      aria-expanded={workspaceMenuOpen}
                      aria-haspopup="listbox"
                      className="inline-flex h-11 max-w-full items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 text-[13.5px] font-semibold text-[var(--text-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors hover:bg-[var(--bg-surface-muted)] cursor-pointer"
                    >
                      <Globe2 className="h-4 w-4 shrink-0 text-[var(--accent-periwinkle)]" strokeWidth={1.9} />
                      <span className="truncate">{workspaceLabel}</span>
                      <ChevronDown
                        className={cn(
                          'h-4 w-4 shrink-0 text-[var(--text-tertiary)] transition-transform duration-200',
                          workspaceMenuOpen && 'rotate-180',
                        )}
                        strokeWidth={1.9}
                      />
                    </button>

                    {workspaceMenuOpen && (
                      <div
                        role="listbox"
                        aria-label="Seleccionar sucursal"
                        className="bento-card absolute left-0 top-full z-40 mt-2 w-72 overflow-hidden rounded-[20px] p-1.5 shadow-[var(--modal-shadow)]"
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
                              ? 'bg-[var(--accent-lime)] text-[var(--accent-lime-ink)] font-semibold'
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
                                    ? 'bg-[var(--accent-lime)] text-[var(--accent-lime-ink)] font-semibold'
                                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]',
                                )}
                              >
                                <span className="flex items-center gap-2 truncate">
                                  <span
                                    className={cn(
                                      'tabular-nums rounded-md px-1.5 py-0.5 text-[10px] font-bold',
                                      isCurrent
                                        ? 'bg-black/12 text-[var(--accent-lime-ink)]'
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
                  <span className="inline-flex h-10 items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 text-[13.5px] font-semibold text-[var(--text-primary)]">
                    <Building2 className="h-4 w-4 text-[var(--accent-periwinkle)]" strokeWidth={1.9} />
                    <span className="truncate">{workspaceLabel}</span>
                  </span>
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
