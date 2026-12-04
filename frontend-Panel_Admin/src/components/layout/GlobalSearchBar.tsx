import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CarFront, Loader2, Radio, Search, User, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useBranch } from '../../context/BranchContext';
import { driversApi } from '../../features/drivers/api/drivers.api';
import { mobileUnitsApi } from '../../features/mobile-units/api/mobile-units.api';
import { vehiclesApi } from '../../features/vehicles/api/vehicles.api';
import { useDebounce } from '../../hooks/useDebounce';
import { formatDriverCi } from '../../lib/formatters';

/**
 * Buscador global translúcido del Topbar (Ctrl+K / Cmd+K).
 * Consulta en paralelo móviles, conductores y vehículos respetando la sucursal activa.
 */
export function GlobalSearchBar() {
  const { user } = useAuth();
  const { selectedBranchId } = useBranch();
  const navigate = useNavigate();

  const isGlobalAdmin = user?.role === 'ADMIN';
  const branchParam = isGlobalAdmin ? selectedBranchId : undefined;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const debouncedQuery = useDebounce(query.trim(), 300);

  const shouldSearch = open && debouncedQuery.length >= 2;

  const { data, isFetching } = useQuery({
    queryKey: ['global-search', branchParam ?? 'all', debouncedQuery],
    queryFn: async () => {
      const [mobileUnitsRes, driversRes, vehiclesRes] = await Promise.all([
        mobileUnitsApi.listMobileUnits({
          branchId: branchParam,
          search: debouncedQuery,
          limit: 5,
        }),
        driversApi.listDrivers({
          branchId: branchParam,
          search: debouncedQuery,
          limit: 5,
        }),
        vehiclesApi.listVehicles({
          branchId: branchParam,
          search: debouncedQuery,
          limit: 5,
        }),
      ]);
      return {
        mobileUnits: mobileUnitsRes.data,
        drivers: driversRes.data,
        vehicles: vehiclesRes.data,
      };
    },
    enabled: shouldSearch,
    staleTime: 20_000,
  });

  useEffect(() => {
    const handleGlobalKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      } else if (event.key === 'Escape') {
        setOpen(false);
        inputRef.current?.blur();
      }
    };

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    window.addEventListener('keydown', handleGlobalKey);
    window.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleGlobalKey);
      window.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const totalResults =
    (data?.mobileUnits.length ?? 0) +
    (data?.drivers.length ?? 0) +
    (data?.vehicles.length ?? 0);

  const handleSelect = (path: string) => {
    setOpen(false);
    setQuery('');
    navigate(path);
  };

  return (
    <div
      ref={containerRef}
      className="relative hidden w-full max-w-[360px] lg:block"
    >
      <Search
        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-tertiary)]"
        strokeWidth={1.75}
      />

      <input
        ref={inputRef}
        type="text"
        value={query}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        placeholder="Buscar móviles, conductores, placas..."
        aria-label="Buscador global"
        className="glass-pill h-10 w-full rounded-full pl-10 pr-16 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:border-[var(--brand-yellow)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]"
      />

      {query ? (
        <button
          type="button"
          onClick={() => {
            setQuery('');
            inputRef.current?.focus();
          }}
          aria-label="Limpiar búsqueda"
          className="absolute right-3 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-[var(--text-tertiary)] hover:bg-[var(--glass-pill-hover)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      ) : (
        <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-tertiary)]">
          Ctrl K
        </kbd>
      )}

      {open && query.trim().length > 0 && (
        <div className="glass-panel-elevated absolute left-0 right-0 top-full z-50 mt-2 max-h-[420px] overflow-y-auto rounded-[18px] p-2">
          {query.trim().length < 2 ? (
            <p className="px-3 py-4 text-center text-xs text-[var(--text-secondary)]">
              Escribe al menos 2 caracteres para buscar...
            </p>
          ) : isFetching && !data ? (
            <div className="flex items-center justify-center gap-2 py-6 text-xs text-[var(--text-secondary)]">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-yellow)]" />
              Buscando en flota...
            </div>
          ) : totalResults === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-[var(--text-secondary)]">
              Sin coincidencias para &ldquo;{debouncedQuery}&rdquo;.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {data && data.mobileUnits.length > 0 && (
                <div>
                  <p className="px-2.5 pb-1 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                    Móviles
                  </p>
                  {data.mobileUnits.map((unit) => (
                    <button
                      key={unit.id}
                      type="button"
                      onClick={() => handleSelect(`/mobile-units/${unit.id}`)}
                      className="flex w-full items-center gap-2.5 rounded-[11px] px-2.5 py-2 text-left text-xs transition-colors hover:bg-[var(--glass-pill-hover)] cursor-pointer"
                    >
                      <span className="tabular-nums flex h-7 min-w-[34px] items-center justify-center rounded-md bg-[var(--brand-yellow)] px-1.5 font-extrabold text-[#111311]">
                        #{unit.mobileNumber}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold text-[var(--text-primary)]">
                          {unit.firstName} {unit.lastName}
                        </span>
                        <span className="tabular-nums block truncate text-[11px] text-[var(--text-secondary)]">
                          {unit.plate} · {unit.groupName}
                        </span>
                      </span>
                      <Radio className="h-3.5 w-3.5 shrink-0 text-[var(--text-tertiary)]" />
                    </button>
                  ))}
                </div>
              )}

              {data && data.drivers.length > 0 && (
                <div>
                  <p className="px-2.5 pb-1 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                    Conductores
                  </p>
                  {data.drivers.map((driver) => {
                    const fullName = `${driver.firstName} ${driver.lastName}`.trim();
                    const ciLabel = formatDriverCi(
                      driver.ciNumber,
                      driver.ciComplement,
                      driver.ciIssuedDept,
                    );
                    return (
                      <button
                        key={driver.id}
                        type="button"
                        onClick={() => handleSelect(`/drivers/${driver.id}`)}
                        className="flex w-full items-center gap-2.5 rounded-[11px] px-2.5 py-2 text-left text-xs transition-colors hover:bg-[var(--glass-pill-hover)] cursor-pointer"
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--status-neutral-bg)] text-[var(--text-primary)]">
                          <User className="h-3.5 w-3.5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold text-[var(--text-primary)]">
                            {fullName}
                          </span>
                          <span className="tabular-nums block truncate text-[11px] text-[var(--text-secondary)]">
                            CI {ciLabel}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {data && data.vehicles.length > 0 && (
                <div>
                  <p className="px-2.5 pb-1 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                    Vehículos
                  </p>
                  {data.vehicles.map((vehicle) => (
                    <button
                      key={vehicle.id}
                      type="button"
                      onClick={() => handleSelect(`/vehicles/${vehicle.id}`)}
                      className="flex w-full items-center gap-2.5 rounded-[11px] px-2.5 py-2 text-left text-xs transition-colors hover:bg-[var(--glass-pill-hover)] cursor-pointer"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[var(--status-neutral-bg)] text-[var(--text-primary)]">
                        <CarFront className="h-3.5 w-3.5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="tabular-nums block truncate font-bold text-[var(--text-primary)]">
                          {vehicle.plate}
                        </span>
                        <span className="block truncate text-[11px] text-[var(--text-secondary)]">
                          {vehicle.brandName} {vehicle.modelName} ({vehicle.year}) · {vehicle.color}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
