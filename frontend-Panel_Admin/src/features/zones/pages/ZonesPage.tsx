import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Loader2,
  MapPinPlus,
  PanelRightClose,
  PanelRightOpen,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../../context/AuthContext';
import { useBranch } from '../../../context/BranchContext';
import { ApiError } from '../../../lib/api-client';
import { cn } from '../../../lib/cn';
import { Button, FilterPills } from '../../../ui';
import { zonesApi } from '../api/zones.api';
import { DeleteZoneModal } from '../components/DeleteZoneModal';
import type { MapStyleKind } from '../components/MapLayerSelector';
import {
  ZoneFormModal,
  type ZoneFormValues,
} from '../components/ZoneFormModal';
import {
  ZonesListPanel,
  type ZoneStatusFilter,
} from '../components/ZonesListPanel';
import {
  ZonesMapCanvas,
  type MapInteractionMode,
} from '../components/ZonesMapCanvas';

const ZonesMapLibreCanvas = lazy(() =>
  import('../components/ZonesMapLibreCanvas').then((m) => ({
    default: m.ZonesMapLibreCanvas,
  })),
);

const MAP_STYLE_STORAGE_KEY = 'taxiapp_zones_map_style';

function getInitialMapStyle(): MapStyleKind {
  if (typeof window === 'undefined') return 'mapcn';
  try {
    const saved = window.localStorage.getItem(MAP_STYLE_STORAGE_KEY);
    if (saved === 'mapcn' || saved === 'streets' || saved === 'satellite') {
      return saved;
    }
  } catch {
    // Ignora restricciones de almacenamiento
  }
  return 'mapcn';
}
import {
  DEFAULT_ZONE_COLOR,
  DEPARTMENT_DEFAULT_CENTERS,
  FALLBACK_MAP_CENTER,
  pickNextZoneColor,
} from '../lib/zone-constants';
import type {
  ZoneCoordinate,
  ZoneMutationResponse,
  ZoneView,
} from '../types/zone.types';

function extractErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError && error.message) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

function notifyZoneSaved(
  title: string,
  response: ZoneMutationResponse,
) {
  if (response.wasClipped) {
    const neighbors =
      response.clippedAgainst.length > 0
        ? response.clippedAgainst.join(', ')
        : 'zonas vecinas';
    toast.success(title, {
      description: `Contorno recortado automáticamente al ras de: ${neighbors}.`,
      duration: 4800,
    });
    return;
  }
  toast.success(title);
}

export function ZonesPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { branches, selectedBranch, selectedBranchId } = useBranch();
  const isGlobalAdmin = user?.role === 'ADMIN';

  // Estado de búsqueda y filtro del panel lateral
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ZoneStatusFilter>('all');
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [focusRequest, setFocusRequest] = useState<{
    zone: ZoneView;
    seq: number;
  } | null>(null);

  // Estado de interacción sobre el mapa (dibujo / edición de vértices)
  const [mapStyle, setMapStyle] = useState<MapStyleKind>(getInitialMapStyle);
  const [mapMode, setMapMode] = useState<MapInteractionMode>('idle');

  const handleMapStyleChange = useCallback((next: MapStyleKind) => {
    setMapStyle(next);
    try {
      window.localStorage.setItem(MAP_STYLE_STORAGE_KEY, next);
    } catch {
      // Ignora restricciones de almacenamiento
    }
  }, []);
  const [draftPoints, setDraftPoints] = useState<ZoneCoordinate[]>([]);
  const [geometryHistory, setGeometryHistory] = useState<ZoneCoordinate[][]>([]);
  const [draftColor, setDraftColor] = useState<string>(DEFAULT_ZONE_COLOR);
  const [editingGeometryZone, setEditingGeometryZone] =
    useState<ZoneView | null>(null);

  // Estado de diseño: panel colapsable en PC y conmutador Mapa/Lista en móvil
  const [panelOpen, setPanelOpen] = useState(true);
  const [mobileTab, setMobileTab] = useState<'map' | 'list'>('map');

  // Notifica al lienzo del mapa (Leaflet / MapLibre) al expandir o colapsar el panel
  useEffect(() => {
    const timer = window.setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
    }, 60);
    return () => window.clearTimeout(timer);
  }, [panelOpen, mobileTab]);

  // Modales
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [formModalMode, setFormModalMode] = useState<'create' | 'edit'>(
    'create',
  );
  const [editingZone, setEditingZone] = useState<ZoneView | null>(null);
  const [deletingZone, setDeletingZone] = useState<ZoneView | null>(null);

  const effectiveBranchId = isGlobalAdmin
    ? (selectedBranchId ?? undefined)
    : (user?.branchId ?? selectedBranchId ?? undefined);

  const zonesQuery = useQuery({
    queryKey: ['zones', effectiveBranchId ?? 'all'],
    queryFn: () => zonesApi.listZones({ branchId: effectiveBranchId }),
    staleTime: 30_000,
  });

  const zones = zonesQuery.data ?? [];

  const coverageStats = useMemo(() => {
    let active = 0;
    let inactive = 0;
    let totalAreaSqm = 0;
    for (const z of zones) {
      if (z.isActive) active += 1;
      else inactive += 1;
      totalAreaSqm += z.areaSqm || 0;
    }
    return { active, inactive, totalAreaSqm };
  }, [zones]);

  const filteredZones = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    return zones.filter((zone) => {
      if (statusFilter === 'active' && !zone.isActive) return false;
      if (statusFilter === 'inactive' && zone.isActive) return false;
      if (
        normalizedSearch &&
        !zone.name.toLowerCase().includes(normalizedSearch)
      ) {
        return false;
      }
      return true;
    });
  }, [zones, search, statusFilter]);

  // Durante el dibujo/edición mostramos todas las zonas en el mapa para ver los bordes vecinos
  const mapZones = useMemo(() => {
    if (mapMode !== 'idle') return zones;
    if (statusFilter === 'active') return zones.filter((z) => z.isActive);
    if (statusFilter === 'inactive') return zones.filter((z) => !z.isActive);
    return zones;
  }, [zones, statusFilter, mapMode]);

  const defaultCenter = useMemo(() => {
    if (selectedBranch?.departmentCode) {
      return (
        DEPARTMENT_DEFAULT_CENTERS[selectedBranch.departmentCode] ??
        FALLBACK_MAP_CENTER
      );
    }
    return FALLBACK_MAP_CENTER;
  }, [selectedBranch]);

  // Reinicia modo dibujo si el usuario cambia de sucursal en el topbar
  useEffect(() => {
    setMapMode('idle');
    setDraftPoints([]);
    setGeometryHistory([]);
    setEditingGeometryZone(null);
    setSelectedZoneId(null);
    setFocusRequest(null);
  }, [effectiveBranchId]);

  const handleUndoPoint = useCallback(() => {
    setGeometryHistory((prev) => {
      if (prev.length === 0) return prev;
      const previousSnapshot = prev[prev.length - 1];
      setDraftPoints(previousSnapshot);
      return prev.slice(0, -1);
    });
  }, []);

  // Atajos de teclado: Escape cancela y Ctrl+Z / Cmd+Z deshace
  useEffect(() => {
    if (mapMode === 'idle' || formModalOpen || Boolean(deletingZone)) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMapMode('idle');
        setDraftPoints([]);
        setGeometryHistory([]);
        setEditingGeometryZone(null);
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        handleUndoPoint();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mapMode, formModalOpen, deletingZone, handleUndoPoint]);

  const createZoneMutation = useMutation({
    mutationFn: (payload: {
      branchId: string;
      name: string;
      color: string;
      isActive: boolean;
      coordinates: ZoneCoordinate[];
    }) => zonesApi.createZone(payload),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['zones'] });
      setFormModalOpen(false);
      setMapMode('idle');
      setDraftPoints([]);
      setGeometryHistory([]);
      setSelectedZoneId(created.id);
      setFocusRequest((prev) => ({
        zone: created,
        seq: (prev?.seq ?? 0) + 1,
      }));
      notifyZoneSaved(`Zona «${created.name}» creada correctamente.`, created);
    },
    onError: (error) => {
      const msg = extractErrorMessage(
        error,
        'No se pudo crear la zona. Verifica el nombre y el polígono.',
      );
      toast.error(msg);
    },
  });

  const updateZoneMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: {
        name?: string;
        color?: string;
        isActive?: boolean;
        coordinates?: ZoneCoordinate[];
      };
    }) => zonesApi.updateZone(id, payload),
    onSuccess: (updated, variables) => {
      queryClient.invalidateQueries({ queryKey: ['zones'] });
      setFormModalOpen(false);
      setEditingZone(null);
      if (variables.payload.coordinates) {
        setMapMode('idle');
        setDraftPoints([]);
        setGeometryHistory([]);
        setEditingGeometryZone(null);
        notifyZoneSaved(`Contorno de «${updated.name}» actualizado.`, updated);
      } else {
        notifyZoneSaved(`Zona «${updated.name}» actualizada.`, updated);
      }
      setSelectedZoneId(updated.id);
    },
    onError: (error) => {
      const msg = extractErrorMessage(
        error,
        'No se pudo actualizar la zona. Revisa los datos e intenta de nuevo.',
      );
      toast.error(msg);
    },
  });

  const deleteZoneMutation = useMutation({
    mutationFn: (id: string) => zonesApi.deleteZone(id),
    onSuccess: (_, deletedId) => {
      queryClient.invalidateQueries({ queryKey: ['zones'] });
      if (selectedZoneId === deletedId) {
        setSelectedZoneId(null);
      }
      const deletedName = deletingZone?.name;
      setDeletingZone(null);
      toast.success(
        deletedName
          ? `Zona «${deletedName}» eliminada definitivamente.`
          : 'Zona eliminada definitivamente.',
      );
    },
    onError: (error) => {
      toast.error(
        extractErrorMessage(error, 'No se pudo eliminar la zona seleccionada.'),
      );
    },
  });

  // Acciones de dibujo y edición sobre el mapa
  const handleStartDrawing = () => {
    setMobileTab('map');
    setSelectedZoneId(null);
    setEditingGeometryZone(null);
    setDraftPoints([]);
    setGeometryHistory([]);
    setDraftColor(pickNextZoneColor(zones.length));
    setMapMode('drawing');
  };

  const handleAddPoint = useCallback((point: ZoneCoordinate) => {
    setDraftPoints((prev) => {
      setGeometryHistory((hist) => [...hist, prev]);
      return [...prev, point];
    });
  }, []);

  const handleUpdatePoint = useCallback(
    (index: number, point: ZoneCoordinate) => {
      setDraftPoints((prev) => {
        setGeometryHistory((hist) => [...hist, prev]);
        return prev.map((item, idx) => (idx === index ? point : item));
      });
    },
    [],
  );

  const handleRemovePoint = useCallback(
    (index: number) => {
      const minPoints = mapMode === 'editing-geometry' ? 3 : 1;
      setDraftPoints((prev) => {
        if (prev.length <= minPoints) return prev;
        setGeometryHistory((hist) => [...hist, prev]);
        return prev.filter((_, idx) => idx !== index);
      });
    },
    [mapMode],
  );

  const handleCancelDraft = useCallback(() => {
    setMapMode('idle');
    setDraftPoints([]);
    setGeometryHistory([]);
    setEditingGeometryZone(null);
  }, []);

  const handleCloseOrSavePolygon = useCallback(() => {
    if (draftPoints.length < 3) {
      toast.warning('Marca al menos 3 puntos en el mapa para guardar la zona.');
      return;
    }

    if (mapMode === 'drawing') {
      setFormModalMode('create');
      setEditingZone(null);
      setFormModalOpen(true);
      return;
    }

    if (mapMode === 'editing-geometry' && editingGeometryZone) {
      updateZoneMutation.mutate({
        id: editingGeometryZone.id,
        payload: { coordinates: draftPoints },
      });
    }
  }, [draftPoints, mapMode, editingGeometryZone, updateZoneMutation]);

  // Acciones desde el panel lateral y selección en mapa
  const handleFocusZone = useCallback((zone: ZoneView) => {
    setMobileTab('map');
    setSelectedZoneId(zone.id);
    setFocusRequest((prev) => ({
      zone,
      seq: (prev?.seq ?? 0) + 1,
    }));
  }, []);

  const handleSelectZoneOnMap = useCallback((zone: ZoneView | null) => {
    setSelectedZoneId(zone ? zone.id : null);
  }, []);

  const handleOpenEditModal = useCallback((zone: ZoneView) => {
    setSelectedZoneId(zone.id);
    setFormModalMode('edit');
    setEditingZone(zone);
    setFormModalOpen(true);
  }, []);

  const handleStartEditGeometry = useCallback((zone: ZoneView) => {
    setMobileTab('map');
    setFormModalOpen(false);
    setEditingZone(null);
    setSelectedZoneId(zone.id);
    setEditingGeometryZone(zone);
    // Quita el punto duplicado de cierre si el anillo viene cerrado desde el backend
    const pts = zone.coordinates.map((pt) => ({ ...pt }));
    if (pts.length > 3) {
      const first = pts[0];
      const last = pts[pts.length - 1];
      if (first.lat === last.lat && first.lng === last.lng) {
        pts.pop();
      }
    }
    setDraftPoints(pts);
    setGeometryHistory([]);
    setDraftColor(zone.color || DEFAULT_ZONE_COLOR);
    setMapMode('editing-geometry');
    setFocusRequest((prev) => ({
      zone,
      seq: (prev?.seq ?? 0) + 1,
    }));
  }, []);

  const handleFormSubmit = (values: ZoneFormValues) => {
    if (formModalMode === 'create') {
      createZoneMutation.mutate({
        branchId: values.branchId,
        name: values.name,
        color: values.color,
        isActive: values.isActive,
        coordinates: draftPoints,
      });
      return;
    }

    if (editingZone) {
      updateZoneMutation.mutate({
        id: editingZone.id,
        payload: {
          name: values.name,
          color: values.color,
          isActive: values.isActive,
        },
      });
    }
  };

  const handleCloseFormModal = () => {
    // En modo creación conservamos draftPoints para que el usuario pueda ajustar el polígono
    setFormModalOpen(false);
    if (formModalMode === 'edit') {
      setEditingZone(null);
    }
  };

  const canUndo = geometryHistory.length > 0;

  const isBusySavingGeometry =
    mapMode === 'editing-geometry' && updateZoneMutation.isPending;

  const mobileTabOptions: Array<{ value: 'map' | 'list'; label: string }> = [
    { value: 'map', label: 'Mapa' },
    { value: 'list', label: `Zonas (${filteredZones.length})` },
  ];

  return (
    <div className="flex flex-col gap-3">
      {/* Conmutador móvil Mapa | Zonas */}
      <div className="flex items-center justify-between gap-2 lg:hidden">
        <FilterPills
          ariaLabel="Alternar entre mapa y lista de zonas"
          options={mobileTabOptions}
          value={mobileTab}
          onChange={setMobileTab}
        />
        {mapMode === 'idle' && (
          <Button
            type="button"
            size="sm"
            leftIcon={<MapPinPlus className="h-4 w-4" />}
            onClick={handleStartDrawing}
          >
            Nueva zona
          </Button>
        )}
      </div>

      <div
        className={cn(
          'grid grid-cols-1 gap-4',
          panelOpen
            ? 'lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_400px]'
            : 'lg:grid-cols-1',
        )}
      >
        {/* Columna principal: Mapa protagonista a altura completa */}
        <section
          aria-label="Mapa de zonas de cobertura"
          className={cn(
            'bento-card relative isolate z-0 w-full flex-col overflow-hidden',
            mobileTab === 'list' ? 'hidden lg:flex' : 'flex',
          )}
        >
          {/* Isla flotante superior izquierda (solo en modo idle) */}
          {mapMode === 'idle' && (
            <div className="pointer-events-auto absolute left-16 top-3.5 z-[410] hidden items-center gap-2 lg:flex">
              <Button
                type="button"
                size="sm"
                leftIcon={<MapPinPlus className="h-4 w-4" />}
                onClick={handleStartDrawing}
                className="shadow-[var(--glass-shadow)]"
              >
                Nueva zona
              </Button>
              <button
                type="button"
                onClick={() => setPanelOpen((prev) => !prev)}
                aria-pressed={!panelOpen}
                aria-label={panelOpen ? 'Expandir mapa' : 'Mostrar panel de zonas'}
                title={panelOpen ? 'Expandir mapa' : 'Mostrar panel de zonas'}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)]/95 px-3.5 text-xs font-semibold text-[var(--text-primary)] shadow-[var(--glass-shadow)] backdrop-blur-md transition hover:bg-[var(--bg-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
              >
                {panelOpen ? (
                  <>
                    <PanelRightClose className="h-4 w-4 text-[var(--text-secondary)]" />
                    <span>Expandir mapa</span>
                  </>
                ) : (
                  <>
                    <PanelRightOpen className="h-4 w-4 text-[var(--text-secondary)]" />
                    <span>Zonas ({zones.length})</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Contenedor del mapa interactivo */}
          <div className="relative h-[calc(100dvh-215px)] min-h-[440px] w-full lg:h-[calc(100dvh-124px)]">
            {mapStyle === 'mapcn' ? (
              <Suspense
                fallback={
                  <div className="flex h-full w-full items-center justify-center gap-2 bg-[var(--bg-card-subtle)] text-xs font-medium text-[var(--text-secondary)]">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Cargando mapa vectorial...</span>
                  </div>
                }
              >
                <ZonesMapLibreCanvas
                  zones={mapZones}
                  selectedZoneId={selectedZoneId}
                  focusRequest={focusRequest}
                  defaultCenter={defaultCenter}
                  branchScopeKey={effectiveBranchId ?? 'all'}
                  mode={mapMode}
                  draftPoints={draftPoints}
                  canUndo={canUndo}
                  isSaving={isBusySavingGeometry}
                  editingZoneId={editingGeometryZone?.id ?? null}
                  draftColor={draftColor}
                  mapStyle={mapStyle}
                  onMapStyleChange={handleMapStyleChange}
                  onAddPoint={handleAddPoint}
                  onUpdatePoint={handleUpdatePoint}
                  onRemovePoint={handleRemovePoint}
                  onUndoPoint={handleUndoPoint}
                  onClosePolygon={handleCloseOrSavePolygon}
                  onCancelDraft={handleCancelDraft}
                  onSelectZone={handleSelectZoneOnMap}
                  onEditSelectedZone={handleOpenEditModal}
                  onEditSelectedZoneGeometry={handleStartEditGeometry}
                  onDeleteSelectedZone={setDeletingZone}
                />
              </Suspense>
            ) : (
              <ZonesMapCanvas
                zones={mapZones}
                selectedZoneId={selectedZoneId}
                focusRequest={focusRequest}
                defaultCenter={defaultCenter}
                branchScopeKey={effectiveBranchId ?? 'all'}
                mode={mapMode}
                draftPoints={draftPoints}
                canUndo={canUndo}
                isSaving={isBusySavingGeometry}
                editingZoneId={editingGeometryZone?.id ?? null}
                draftColor={draftColor}
                mapStyle={mapStyle}
                onMapStyleChange={handleMapStyleChange}
                onAddPoint={handleAddPoint}
                onUpdatePoint={handleUpdatePoint}
                onRemovePoint={handleRemovePoint}
                onUndoPoint={handleUndoPoint}
                onClosePolygon={handleCloseOrSavePolygon}
                onCancelDraft={handleCancelDraft}
                onSelectZone={handleSelectZoneOnMap}
                onEditSelectedZone={handleOpenEditModal}
                onEditSelectedZoneGeometry={handleStartEditGeometry}
                onDeleteSelectedZone={setDeletingZone}
              />
            )}
          </div>
        </section>

        {/* Panel derecho colapsable: Zonas registradas */}
        <ZonesListPanel
          zones={filteredZones}
          totalActiveCount={coverageStats.active}
          totalInactiveCount={coverageStats.inactive}
          totalAreaSqm={coverageStats.totalAreaSqm}
          isLoading={zonesQuery.isLoading}
          search={search}
          onSearchChange={setSearch}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          selectedZoneId={selectedZoneId}
          disabledActions={mapMode !== 'idle'}
          onFocusZone={handleFocusZone}
          onEditZone={handleOpenEditModal}
          onDeleteZone={setDeletingZone}
          className={
            panelOpen
              ? mobileTab === 'map'
                ? 'hidden lg:flex'
                : 'flex'
              : mobileTab === 'list'
                ? 'flex lg:hidden'
                : 'hidden'
          }
        />
      </div>

      {/* Modal de creación / edición de metadatos */}
      <ZoneFormModal
        open={formModalOpen}
        mode={formModalMode}
        zone={editingZone}
        initialColor={draftColor}
        pointsCount={draftPoints.length}
        isGlobalAdmin={isGlobalAdmin}
        branches={branches}
        defaultBranchId={effectiveBranchId ?? null}
        isSubmitting={
          createZoneMutation.isPending || updateZoneMutation.isPending
        }
        onClose={handleCloseFormModal}
        onSubmit={handleFormSubmit}
        onStartEditGeometry={handleStartEditGeometry}
      />

      {/* Modal de confirmación de eliminación definitiva */}
      <DeleteZoneModal
        zone={deletingZone}
        isDeleting={deleteZoneMutation.isPending}
        onClose={() => setDeletingZone(null)}
        onConfirm={(zone) => deleteZoneMutation.mutate(zone.id)}
      />
    </div>
  );
}
