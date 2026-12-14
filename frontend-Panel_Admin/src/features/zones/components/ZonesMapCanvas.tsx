import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Check,
  Loader2,
  Minus,
  Pencil,
  Plus,
  Trash2,
  Undo2,
  Waypoints,
  X,
} from 'lucide-react';
import { cn } from '../../../lib/cn';
import { formatAreaSqm } from '../lib/zone-constants';
import type { ZoneCoordinate, ZoneView } from '../types/zone.types';
import { MapLayerSelector, type MapStyleKind } from './MapLayerSelector';

export type MapInteractionMode = 'idle' | 'drawing' | 'editing-geometry';

interface ZonesMapCanvasProps {
  zones: ZoneView[];
  selectedZoneId: string | null;
  focusRequest: { zone: ZoneView; seq: number } | null;
  defaultCenter: ZoneCoordinate;
  branchScopeKey: string;
  mode: MapInteractionMode;
  draftPoints: ZoneCoordinate[];
  canUndo: boolean;
  isSaving?: boolean;
  editingZoneId: string | null;
  draftColor: string;
  mapStyle: MapStyleKind;
  onMapStyleChange: (next: MapStyleKind) => void;
  onAddPoint: (point: ZoneCoordinate) => void;
  onUpdatePoint: (index: number, point: ZoneCoordinate) => void;
  onRemovePoint: (index: number) => void;
  onUndoPoint: () => void;
  onClosePolygon: () => void;
  onCancelDraft: () => void;
  onSelectZone: (zone: ZoneView | null) => void;
  onEditSelectedZone: (zone: ZoneView) => void;
  onEditSelectedZoneGeometry?: (zone: ZoneView) => void;
  onDeleteSelectedZone?: (zone: ZoneView) => void;
}

function getTileConfig(style: MapStyleKind) {
  if (style === 'satellite') {
    return {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      attribution: '&copy; Esri',
      maxZoom: 19,
      isDark: true,
    };
  }
  return {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap',
    maxZoom: 19,
    isDark: false,
  };
}

interface ScreenRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

function rectsOverlap(a: ScreenRect, b: ScreenRect, padding = 6): boolean {
  return !(
    a.right + padding < b.left ||
    a.left - padding > b.right ||
    a.bottom + padding < b.top ||
    a.top - padding > b.bottom
  );
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function ZonesMapCanvas({
  zones,
  selectedZoneId,
  focusRequest,
  defaultCenter,
  branchScopeKey,
  mode,
  draftPoints,
  canUndo,
  isSaving = false,
  editingZoneId,
  draftColor,
  mapStyle,
  onMapStyleChange,
  onAddPoint,
  onUpdatePoint,
  onRemovePoint,
  onUndoPoint,
  onClosePolygon,
  onCancelDraft,
  onSelectZone,
  onEditSelectedZone,
  onEditSelectedZoneGeometry,
  onDeleteSelectedZone,
}: ZonesMapCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const zonesLayerRef = useRef<L.LayerGroup | null>(null);
  const draftLayerRef = useRef<L.LayerGroup | null>(null);
  const fittedScopeRef = useRef<string | null>(null);

  const [viewRevision, setViewRevision] = useState<number>(0);

  const selectedZone = useMemo(
    () => zones.find((z) => z.id === selectedZoneId) ?? null,
    [zones, selectedZoneId],
  );

  // Refs estables para callbacks usados en listeners de Leaflet
  const modeRef = useRef(mode);
  const onAddPointRef = useRef(onAddPoint);
  const onUpdatePointRef = useRef(onUpdatePoint);
  const onRemovePointRef = useRef(onRemovePoint);
  const onClosePolygonRef = useRef(onClosePolygon);
  const onSelectZoneRef = useRef(onSelectZone);

  modeRef.current = mode;
  onAddPointRef.current = onAddPoint;
  onUpdatePointRef.current = onUpdatePoint;
  onRemovePointRef.current = onRemovePoint;
  onClosePolygonRef.current = onClosePolygon;
  onSelectZoneRef.current = onSelectZone;

  // Inicialización única del mapa Leaflet
  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      center: [defaultCenter.lat, defaultCenter.lng],
      zoom: 14,
      zoomControl: false,
      doubleClickZoom: false,
    });

    const initialConfig = getTileConfig(mapStyle);
    const initialTile = L.tileLayer(initialConfig.url, {
      attribution: initialConfig.attribution,
      maxZoom: initialConfig.maxZoom,
    }).addTo(map);

    const zonesLayer = L.layerGroup().addTo(map);
    const draftLayer = L.layerGroup().addTo(map);

    const bumpView = () => setViewRevision((n) => n + 1);
    map.on('zoomend', bumpView);
    map.on('moveend', bumpView);

    map.on('click', (event: L.LeafletMouseEvent) => {
      if (modeRef.current === 'drawing' || modeRef.current === 'editing-geometry') {
        onAddPointRef.current({
          lat: Number(event.latlng.lat.toFixed(6)),
          lng: Number(event.latlng.lng.toFixed(6)),
        });
      } else {
        onSelectZoneRef.current(null);
      }
    });

    mapRef.current = map;
    tileLayerRef.current = initialTile;
    zonesLayerRef.current = zonesLayer;
    draftLayerRef.current = draftLayer;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      zonesLayerRef.current = null;
      draftLayerRef.current = null;
    };
  }, []);

  // Actualiza capa base al cambiar entre Calles y Satélite
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const cfg = getTileConfig(mapStyle);
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
    }).addTo(map);
    tileLayerRef.current.bringToBack();
  }, [mapStyle]);

  // Auto-encuadre al cambiar de sucursal o recibir zonas iniciales
  useEffect(() => {
    const map = mapRef.current;
    if (!map || mode !== 'idle') return;

    const scopeSignature = `${branchScopeKey}:${zones.length > 0 ? 'has-zones' : 'empty'}`;
    if (fittedScopeRef.current === scopeSignature) return;

    if (zones.length > 0) {
      const allLatLngs: L.LatLngExpression[] = [];
      for (const zone of zones) {
        for (const pt of zone.coordinates) {
          allLatLngs.push([pt.lat, pt.lng]);
        }
      }
      if (allLatLngs.length >= 3) {
        map.fitBounds(L.latLngBounds(allLatLngs), {
          padding: [40, 40],
          maxZoom: 15,
        });
        fittedScopeRef.current = scopeSignature;
      }
    } else {
      map.setView([defaultCenter.lat, defaultCenter.lng], 13, { animate: true });
      fittedScopeRef.current = scopeSignature;
    }
  }, [zones, branchScopeKey, defaultCenter.lat, defaultCenter.lng, mode]);

  // Enfoque suave al pulsar "Centrar en mapa"
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusRequest) return;

    const { zone } = focusRequest;
    if (zone.coordinates.length >= 3) {
      const bounds = L.latLngBounds(
        zone.coordinates.map((pt) => [pt.lat, pt.lng] as L.LatLngExpression),
      );
      map.flyToBounds(bounds, {
        padding: [72, 72],
        maxZoom: 16,
        duration: 0.65,
      });
    } else {
      map.flyTo([zone.center.lat, zone.center.lng], 15, { duration: 0.65 });
    }
  }, [focusRequest]);

  // Renderizado de polígonos con resaltado destacado y anti-colisión de etiquetas
  useEffect(() => {
    const map = mapRef.current;
    const layer = zonesLayerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();

    const currentZoom = map.getZoom();
    const hasSelection = mode === 'idle' && Boolean(selectedZoneId);
    const placedLabelRects: ScreenRect[] = [];

    // Prioriza la zona seleccionada y luego las de mayor área para asignar etiquetas sin choques
    const prioritizedZones = [...zones].sort((a, b) => {
      if (a.id === selectedZoneId) return -1;
      if (b.id === selectedZoneId) return 1;
      return (b.areaSqm || 0) - (a.areaSqm || 0);
    });

    const visiblePermanentLabelIds = new Set<string>();

    for (const zone of prioritizedZones) {
      if (mode === 'editing-geometry' && zone.id === editingZoneId) continue;
      if (zone.coordinates.length < 3) continue;

      const isSelected = zone.id === selectedZoneId && mode === 'idle';

      // Calcula el tamaño del polígono en píxeles de pantalla
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const pt of zone.coordinates) {
        const px = map.latLngToContainerPoint([pt.lat, pt.lng]);
        if (px.x < minX) minX = px.x;
        if (px.x > maxX) maxX = px.x;
        if (px.y < minY) minY = px.y;
        if (px.y > maxY) maxY = px.y;
      }

      const polyWidth = maxX - minX;
      const polyHeight = maxY - minY;
      const centerPx = map.latLngToContainerPoint([
        zone.center.lat,
        zone.center.lng,
      ]);

      const estWidth = Math.min(148, Math.max(54, zone.name.length * 6.8 + 24));
      const estHeight = 22;
      const candidateRect: ScreenRect = {
        left: centerPx.x - estWidth / 2,
        top: centerPx.y - estHeight / 2,
        right: centerPx.x + estWidth / 2,
        bottom: centerPx.y + estHeight / 2,
      };

      const fitsPolygon = currentZoom >= 13 && polyWidth >= 56 && polyHeight >= 26;
      const collides = placedLabelRects.some((r) =>
        rectsOverlap(r, candidateRect, 6),
      );

      if (isSelected || (fitsPolygon && !collides)) {
        visiblePermanentLabelIds.add(zone.id);
        placedLabelRects.push(candidateRect);
      }
    }

    // Dibuja primero las no seleccionadas y al final la seleccionada encima de todas
    const drawOrder = [...zones].sort((a, b) => {
      if (a.id === selectedZoneId) return 1;
      if (b.id === selectedZoneId) return -1;
      return 0;
    });

    for (const zone of drawOrder) {
      if (mode === 'editing-geometry' && zone.id === editingZoneId) continue;
      if (zone.coordinates.length < 3) continue;

      const isSelected = zone.id === selectedZoneId && mode === 'idle';
      const latLngs = zone.coordinates.map(
        (pt) => [pt.lat, pt.lng] as L.LatLngExpression,
      );

      // Halo exterior luminoso cuando la zona está seleccionada/centrada
      if (isSelected) {
        L.polygon(latLngs, {
          color: zone.color,
          weight: 11,
          opacity: 0.28,
          fill: false,
          interactive: false,
        }).addTo(layer);
      }

      const polygon = L.polygon(latLngs, {
        color: zone.color,
        weight: isSelected ? 3.5 : hasSelection ? 1.5 : 2,
        opacity: isSelected
          ? 1
          : hasSelection
            ? 0.45
            : zone.isActive
              ? 0.92
              : 0.55,
        fillColor: zone.color,
        fillOpacity: isSelected
          ? 0.42
          : hasSelection
            ? 0.1
            : zone.isActive
              ? 0.24
              : 0.1,
        dashArray: zone.isActive ? undefined : '6 6',
      });

      const showPermanent = visiblePermanentLabelIds.has(zone.id);
      const labelHtml = `<span class="apptaxi-zone-label${
        isSelected ? ' apptaxi-zone-label--selected' : ''
      }${zone.isActive ? '' : ' apptaxi-zone-label--inactive'}"><span class="apptaxi-zone-label-dot" style="background-color:${escapeHtml(zone.color)}"></span><span class="apptaxi-zone-label-text">${escapeHtml(zone.name)}</span></span>`;

      polygon.bindTooltip(labelHtml, {
        permanent: showPermanent,
        sticky: !showPermanent,
        direction: 'center',
        className: 'apptaxi-zone-label-tooltip',
        interactive: false,
      });

      polygon.on('click', (event: L.LeafletMouseEvent) => {
        if (modeRef.current === 'idle') {
          L.DomEvent.stopPropagation(event);
          onSelectZoneRef.current(zone);
        }
      });

      polygon.addTo(layer);
    }
  }, [zones, selectedZoneId, mode, editingZoneId, viewRevision]);

  // Renderizado del borrador de polígono y vértices (dibujo / edición de geometría)
  useEffect(() => {
    const layer = draftLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    if (mode === 'idle' || draftPoints.length === 0) return;

    const livePoints = draftPoints.map((pt) => ({ ...pt }));
    const toLatLngs = (pts: ZoneCoordinate[]) =>
      pts.map((pt) => [pt.lat, pt.lng] as L.LatLngExpression);

    let draftShape: L.Polygon | L.Polyline | null = null;

    if (livePoints.length >= 3) {
      draftShape = L.polygon(toLatLngs(livePoints), {
        color: draftColor,
        weight: 2.5,
        fillColor: draftColor,
        fillOpacity: 0.28,
        dashArray: mode === 'drawing' ? '6 4' : undefined,
        interactive: false,
      }).addTo(layer);
    } else if (livePoints.length === 2) {
      draftShape = L.polyline(toLatLngs(livePoints), {
        color: draftColor,
        weight: 2.5,
        dashArray: '6 4',
        interactive: false,
      }).addTo(layer);
    }

    livePoints.forEach((pt, idx) => {
      const isFirstClosable =
        mode === 'drawing' && idx === 0 && livePoints.length >= 3;
      const isEditable = mode === 'editing-geometry';

      const dotClass = isEditable
        ? 'apptaxi-vertex-dot apptaxi-vertex-dot--editable'
        : isFirstClosable
          ? 'apptaxi-vertex-dot apptaxi-vertex-dot--first'
          : 'apptaxi-vertex-dot';

      const size = isFirstClosable ? 16 : isEditable ? 14 : 12;

      const icon = L.divIcon({
        className: '',
        html: `<div class="${dotClass}"></div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });

      const marker = L.marker([pt.lat, pt.lng], {
        icon,
        draggable: true,
        zIndexOffset: isFirstClosable ? 1000 : 500,
      });

      let wasDragged = false;

      marker.on('dragstart', () => {
        wasDragged = true;
      });

      marker.on('drag', () => {
        const pos = marker.getLatLng();
        livePoints[idx] = {
          lat: Number(pos.lat.toFixed(6)),
          lng: Number(pos.lng.toFixed(6)),
        };
        if (draftShape) {
          draftShape.setLatLngs(toLatLngs(livePoints));
        }
      });

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        onUpdatePointRef.current(idx, {
          lat: Number(pos.lat.toFixed(6)),
          lng: Number(pos.lng.toFixed(6)),
        });
        window.setTimeout(() => {
          wasDragged = false;
        }, 50);
      });

      marker.on('contextmenu', (event: L.LeafletMouseEvent) => {
        L.DomEvent.stopPropagation(event);
        const minPoints = mode === 'editing-geometry' ? 3 : 1;
        if (livePoints.length > minPoints) {
          onRemovePointRef.current(idx);
        }
      });

      if (isFirstClosable) {
        marker.bindTooltip('Clic para guardar zona · Arrastra para mover', {
          direction: 'top',
          offset: [0, -10],
        });
        marker.on('click', (event: L.LeafletMouseEvent) => {
          L.DomEvent.stopPropagation(event);
          if (!wasDragged) {
            onClosePolygonRef.current();
          }
        });
      }

      marker.addTo(layer);
    });
  }, [mode, draftPoints, draftColor]);

  const handleZoomIn = () => mapRef.current?.zoomIn();
  const handleZoomOut = () => mapRef.current?.zoomOut();

  const tileConfig = getTileConfig(mapStyle);
  const canSave = draftPoints.length >= 3 && !isSaving;

  return (
    <div
      className={cn(
        'apptaxi-zones-map relative h-full w-full overflow-hidden rounded-b-[24px]',
        mode !== 'idle' && 'is-drawing',
        mapStyle === 'streets' && 'is-streets-tiles',
        mapStyle === 'satellite' && 'is-satellite',
        tileConfig.isDark && 'is-dark-tiles',
      )}
    >
      <div
        ref={containerRef}
        className="h-full w-full"
        aria-label="Mapa interactivo de zonas y polígonos"
      />

      {/* Controles de zoom personalizados (esquina superior izquierda) */}
      <div className="pointer-events-auto absolute left-3.5 top-3.5 z-[400] flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-[var(--shadow-card)]">
        <button
          type="button"
          onClick={handleZoomIn}
          aria-label="Acercar mapa"
          className="flex h-10 w-10 items-center justify-center text-[var(--text-primary)] transition hover:bg-[var(--bg-card-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--focus-ring)]"
        >
          <Plus className="h-4 w-4" />
        </button>
        <span className="h-px w-full bg-[var(--border-subtle)]" />
        <button
          type="button"
          onClick={handleZoomOut}
          aria-label="Alejar mapa"
          className="flex h-10 w-10 items-center justify-center text-[var(--text-primary)] transition hover:bg-[var(--bg-card-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--focus-ring)]"
        >
          <Minus className="h-4 w-4" />
        </button>
      </div>

      {/* Selector desplegable de capas: Minimal / Calles / Satélite / mapcn */}
      <MapLayerSelector value={mapStyle} onChange={onMapStyleChange} />

      {/* HUD flotante obsidiana durante dibujo o edición de vértices */}
      {mode !== 'idle' && (
        <div
          role="region"
          aria-label="Controles de dibujo de zona"
          className="pointer-events-auto absolute left-1/2 top-3.5 z-[410] flex max-w-[calc(100%-6.5rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-2xl border border-[var(--sidebar-border)] bg-[var(--bg-obsidian)] px-3.5 py-2 text-[var(--text-sidebar)] shadow-[var(--sidebar-shadow)]"
        >
          <span className="tabular-nums px-1 text-xs font-semibold text-[var(--text-sidebar)]">
            {draftPoints.length}{' '}
            {draftPoints.length === 1 ? 'punto' : 'puntos'}
          </span>

          <button
            type="button"
            onClick={onUndoPoint}
            disabled={!canUndo}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--sidebar-border)] bg-[var(--bg-obsidian-elevated)] px-3 text-xs font-medium text-[var(--text-sidebar)] transition hover:bg-[var(--sidebar-item-hover)] disabled:cursor-not-allowed disabled:opacity-40"
            title="Deshacer último cambio (Ctrl+Z)"
          >
            <Undo2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Deshacer</span>
          </button>

          <button
            type="button"
            onClick={onClosePolygon}
            disabled={!canSave}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--accent-lime)] px-3.5 text-xs font-semibold text-[var(--accent-lime-ink)] transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isSaving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Check className="h-3.5 w-3.5" />
            )}
            <span>
              {mode === 'drawing' ? 'Guardar zona' : 'Guardar trazo'}
            </span>
          </button>

          <button
            type="button"
            onClick={onCancelDraft}
            disabled={isSaving}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--sidebar-border)] bg-transparent px-3 text-xs font-medium text-[var(--text-sidebar-muted)] transition hover:bg-[var(--sidebar-item-hover)] hover:text-[var(--text-sidebar)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <X className="h-3.5 w-3.5" />
            <span>Cancelar</span>
          </button>
        </div>
      )}

      {/* Barra flotante obsidiana de inspección de zona seleccionada */}
      {mode === 'idle' && selectedZone && (
        <div
          role="region"
          aria-label={`Zona seleccionada: ${selectedZone.name}`}
          className="pointer-events-auto absolute bottom-3.5 left-1/2 z-[405] flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 items-center gap-2 rounded-full border border-[var(--sidebar-border)] bg-[var(--bg-obsidian)]/95 py-2 pl-4 pr-2 text-[var(--text-sidebar)] shadow-[var(--sidebar-shadow)] backdrop-blur-md sm:gap-2.5"
        >
          <span
            className="h-3 w-3 shrink-0 rounded-full ring-2 ring-white/30"
            style={{ backgroundColor: selectedZone.color }}
          />
          <div className="min-w-0 pr-1">
            <p className="truncate text-xs font-semibold uppercase tracking-[0.02em] text-[var(--text-sidebar)]">
              {selectedZone.name}
            </p>
            <p className="tabular-nums text-[10.5px] text-[var(--text-sidebar-muted)]">
              {formatAreaSqm(selectedZone.areaSqm)} ·{' '}
              {selectedZone.isActive ? 'Activa' : 'Inactiva'}
            </p>
          </div>
          {onEditSelectedZoneGeometry && (
            <button
              type="button"
              onClick={() => onEditSelectedZoneGeometry(selectedZone)}
              title="Ajustar vértices del contorno"
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--sidebar-border)] bg-[var(--bg-obsidian-elevated)] px-3 text-xs font-medium text-[var(--text-sidebar)] transition hover:bg-[var(--sidebar-item-hover)]"
            >
              <Waypoints className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Contorno</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onEditSelectedZone(selectedZone)}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-[var(--accent-lime)] px-3 text-xs font-semibold text-[var(--accent-lime-ink)] transition hover:brightness-95"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Editar</span>
          </button>
          {onDeleteSelectedZone && (
            <button
              type="button"
              onClick={() => onDeleteSelectedZone(selectedZone)}
              aria-label={`Eliminar zona ${selectedZone.name}`}
              title="Eliminar zona"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[var(--text-sidebar-muted)] transition hover:bg-red-500/20 hover:text-red-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onSelectZone(null)}
            aria-label="Quitar selección"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[var(--text-sidebar-muted)] transition hover:bg-[var(--sidebar-item-hover)] hover:text-[var(--text-sidebar)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Ayuda contextual discreta en modo edición de vértices */}
      {mode === 'editing-geometry' && (
        <div className="pointer-events-none absolute bottom-3.5 left-3.5 z-[400] hidden rounded-full border border-[var(--sidebar-border)] bg-[var(--bg-obsidian)]/90 px-3.5 py-1.5 text-[11px] font-medium text-[var(--text-sidebar-muted)] backdrop-blur-md sm:block">
          Arrastra los vértices · Clic en el mapa agrega punto · Clic derecho lo quita · Ctrl+Z deshace
        </div>
      )}
    </div>
  );
}
