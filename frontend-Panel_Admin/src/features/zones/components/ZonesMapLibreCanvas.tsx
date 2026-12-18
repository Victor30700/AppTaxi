import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  AlertTriangle,
  Check,
  Loader2,
  Minus,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Undo2,
  Waypoints,
  X,
} from 'lucide-react';
import { SYSTEM_MAP_QUERY_KEY } from '../../../context/BrandingContext';
import { useTheme } from '../../../context/ThemeContext';
import { cn } from '../../../lib/cn';
import { systemSettingsApi } from '../../system-settings/api/system-settings.api';
import { buildProtomapsStyle } from '../lib/pmtiles-style';
import { formatAreaSqm } from '../lib/zone-constants';
import type { ZoneCoordinate, ZoneView } from '../types/zone.types';
import { MapLayerSelector, type MapStyleKind } from './MapLayerSelector';
import type { MapInteractionMode } from './ZonesMapCanvas';

interface ZonesMapLibreCanvasProps {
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

const LIBERTY_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
const MAX_MAP_RECOVERY_ATTEMPTS = 5;

const ZONES_SOURCE_ID = 'apptaxi-zones-source';
const DRAFT_SOURCE_ID = 'apptaxi-draft-source';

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

function closeRing(coords: ZoneCoordinate[]): [number, number][] {
  const ring: [number, number][] = coords.map((pt) => [pt.lng, pt.lat]);
  if (ring.length >= 3) {
    const first = ring[0];
    const last = ring[ring.length - 1];
    if (first[0] !== last[0] || first[1] !== last[1]) {
      ring.push([first[0], first[1]]);
    }
  }
  return ring;
}

function buildZonesGeoJson(
  zones: ZoneView[],
  selectedZoneId: string | null,
  mode: MapInteractionMode,
  editingZoneId: string | null,
): GeoJSON.FeatureCollection {
  const hasSelection = mode === 'idle' && Boolean(selectedZoneId);
  const features: GeoJSON.Feature[] = [];

  for (const zone of zones) {
    if (mode === 'editing-geometry' && zone.id === editingZoneId) continue;
    if (zone.coordinates.length < 3) continue;

    const isSelected = zone.id === selectedZoneId && mode === 'idle';
    features.push({
      type: 'Feature',
      properties: {
        id: zone.id,
        name: zone.name,
        color: zone.color,
        isActive: zone.isActive,
        isSelected,
        fillOpacity: isSelected
          ? 0.42
          : hasSelection
            ? 0.1
            : zone.isActive
              ? 0.24
              : 0.1,
        lineWidth: isSelected ? 3.5 : hasSelection ? 1.5 : 2,
        lineOpacity: isSelected
          ? 1
          : hasSelection
            ? 0.45
            : zone.isActive
              ? 0.92
              : 0.55,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [closeRing(zone.coordinates)],
      },
    });
  }

  return { type: 'FeatureCollection', features };
}

function buildDraftGeoJson(
  draftPoints: ZoneCoordinate[],
  draftColor: string,
): GeoJSON.FeatureCollection {
  if (draftPoints.length < 2) {
    return { type: 'FeatureCollection', features: [] };
  }
  if (draftPoints.length === 2) {
    return {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { color: draftColor },
          geometry: {
            type: 'LineString',
            coordinates: draftPoints.map((pt) => [pt.lng, pt.lat]),
          },
        },
      ],
    };
  }
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: { color: draftColor },
        geometry: {
          type: 'Polygon',
          coordinates: [closeRing(draftPoints)],
        },
      },
    ],
  };
}

function safeSetPaint(
  map: maplibregl.Map,
  layerId: string,
  property: Parameters<maplibregl.Map['setPaintProperty']>[1],
  value: string | number,
) {
  if (!map.getLayer(layerId)) return;
  try {
    map.setPaintProperty(layerId, property, value);
  } catch {
    // Ignora propiedades no aplicables al estilo actual
  }
}

/**
 * Adapta el estilo vectorial `liberty` de OpenFreeMap al tema actual:
 * - Claro: mantiene el estilo original íntegro con halos reforzados.
 * - Oscuro: transforma `liberty` a Obsidiana + vías en blanco/plata suave,
 *   conservando EXACTAMENTE los mismos barrios, calles, paradas y lugares al mismo zoom.
 */
function enhanceVectorReadability(
  map: maplibregl.Map,
  theme: 'light' | 'dark',
) {
  const layers = map.getStyle()?.layers ?? [];

  if (theme === 'dark') {
    safeSetPaint(map, 'background', 'background-color', '#0c0d10');
    safeSetPaint(map, 'natural_earth', 'raster-opacity', 0);

    for (const layer of layers) {
      const id = layer.id;
      if (id.startsWith('apptaxi-')) continue;

      if (layer.type === 'fill') {
        if (id === 'water') {
          safeSetPaint(map, id, 'fill-color', '#0f1d2c');
        } else if (
          id === 'park' ||
          id === 'landcover_wood' ||
          id === 'landcover_grass' ||
          id === 'landuse_pitch'
        ) {
          safeSetPaint(map, id, 'fill-color', '#131b17');
        } else if (id === 'building') {
          safeSetPaint(map, id, 'fill-color', '#17181d');
          safeSetPaint(map, id, 'fill-outline-color', '#202229');
        } else {
          safeSetPaint(map, id, 'fill-color', '#111216');
        }
      } else if (layer.type === 'fill-extrusion') {
        safeSetPaint(map, id, 'fill-extrusion-color', '#1a1c22');
      } else if (layer.type === 'line') {
        if (id.startsWith('waterway')) {
          safeSetPaint(map, id, 'line-color', '#18324d');
        } else if (id === 'park_outline') {
          safeSetPaint(map, id, 'line-color', '#1c2620');
        } else if (id.startsWith('boundary')) {
          safeSetPaint(map, id, 'line-color', '#343742');
        } else if (id.includes('casing')) {
          safeSetPaint(map, id, 'line-color', '#0b0c0f');
        } else if (id.includes('motorway') && !id.includes('link')) {
          safeSetPaint(map, id, 'line-color', '#787c8a');
        } else if (id.includes('trunk_primary')) {
          safeSetPaint(map, id, 'line-color', '#5c606e');
        } else if (id.includes('secondary_tertiary')) {
          safeSetPaint(map, id, 'line-color', '#424550');
        } else if (
          id.includes('minor') ||
          id.includes('street') ||
          id.includes('link')
        ) {
          safeSetPaint(map, id, 'line-color', '#2c2e36');
        } else if (id.includes('path') || id.includes('service')) {
          safeSetPaint(map, id, 'line-color', '#202228');
        } else if (id.includes('rail') || id.includes('aeroway')) {
          safeSetPaint(map, id, 'line-color', '#30323c');
        }
      } else if (layer.type === 'symbol') {
        if (id.includes('shield')) continue;
        if (id.startsWith('label_')) {
          safeSetPaint(map, id, 'text-color', '#f4f4f5');
          safeSetPaint(map, id, 'text-halo-color', '#0b0c0e');
          safeSetPaint(map, id, 'text-halo-width', 1.8);
        } else if (id.startsWith('highway-name')) {
          safeSetPaint(map, id, 'text-color', '#d4d4d8');
          safeSetPaint(map, id, 'text-halo-color', '#0b0c0e');
          safeSetPaint(map, id, 'text-halo-width', 1.5);
        } else if (id === 'poi_transit') {
          safeSetPaint(map, id, 'text-color', '#93c5fd');
          safeSetPaint(map, id, 'text-halo-color', '#0b0c0e');
          safeSetPaint(map, id, 'text-halo-width', 1.5);
        } else if (id.startsWith('water')) {
          safeSetPaint(map, id, 'text-color', '#7dd3fc');
          safeSetPaint(map, id, 'text-halo-color', '#0b0c0e');
          safeSetPaint(map, id, 'text-halo-width', 1.4);
        } else {
          safeSetPaint(map, id, 'text-color', '#cbd5e1');
          safeSetPaint(map, id, 'text-halo-color', '#0b0c0e');
          safeSetPaint(map, id, 'text-halo-width', 1.4);
        }
      }
    }
  } else {
    // Modo claro (`liberty` original) con halo blanco reforzado para máxima lectura
    for (const layer of layers) {
      if (layer.type !== 'symbol' || layer.id.includes('shield')) continue;
      if (
        layer.id.includes('road') ||
        layer.id.includes('highway') ||
        layer.id.includes('label') ||
        layer.id.includes('poi')
      ) {
        safeSetPaint(map, layer.id, 'text-halo-color', '#ffffff');
        safeSetPaint(map, layer.id, 'text-halo-width', 1.4);
      }
    }
  }
}

/**
 * Encuentra la primera capa de texto de calles/barrios/POIs que esté DESPUÉS
 * de todas las capas viales (evitando `water_name` o `road_oneway` que están
 * debajo de las calles). Así los polígonos siempre quedan sobre las avenidas
 * y debajo de los nombres de calles.
 */
function findFirstLabelLayerId(map: maplibregl.Map): string | undefined {
  const layers = map.getStyle()?.layers ?? [];
  let lastRoadLineIdx = -1;
  layers.forEach((layer, idx) => {
    if (
      layer.type === 'line' &&
      !layer.id.startsWith('apptaxi-') &&
      (layer.id.includes('highway') ||
        layer.id.includes('road') ||
        layer.id.includes('railway') ||
        layer.id.includes('bridge') ||
        layer.id.includes('tunnel'))
    ) {
      lastRoadLineIdx = idx;
    }
  });

  for (let i = lastRoadLineIdx + 1; i < layers.length; i++) {
    const layer = layers[i];
    if (layer.type === 'symbol' && !layer.id.startsWith('apptaxi-')) {
      return layer.id;
    }
  }
  return undefined;
}

function ensureCustomLayers(
  map: maplibregl.Map,
  theme: 'light' | 'dark',
  useLibertyFallback: boolean,
) {
  if (useLibertyFallback) {
    enhanceVectorReadability(map, theme);
  }
  const firstLabelLayerId = findFirstLabelLayerId(map);

  if (!map.getSource(ZONES_SOURCE_ID)) {
    map.addSource(ZONES_SOURCE_ID, {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    });
  }

  // Relleno debajo de los nombres de calles/lugares para no tapar la lectura del mapa
  if (!map.getLayer('apptaxi-zones-fill')) {
    map.addLayer(
      {
        id: 'apptaxi-zones-fill',
        type: 'fill',
        source: ZONES_SOURCE_ID,
        paint: {
          'fill-color': ['get', 'color'],
          'fill-opacity': ['get', 'fillOpacity'],
        },
      },
      firstLabelLayerId,
    );
  }

  if (!map.getLayer('apptaxi-zones-halo')) {
    map.addLayer(
      {
        id: 'apptaxi-zones-halo',
        type: 'line',
        source: ZONES_SOURCE_ID,
        filter: ['==', ['get', 'isSelected'], true],
        paint: {
          'line-color': ['get', 'color'],
          'line-width': 11,
          'line-opacity': 0.28,
        },
      },
      firstLabelLayerId,
    );
  }

  if (!map.getLayer('apptaxi-zones-outline-active')) {
    map.addLayer(
      {
        id: 'apptaxi-zones-outline-active',
        type: 'line',
        source: ZONES_SOURCE_ID,
        filter: ['==', ['get', 'isActive'], true],
        paint: {
          'line-color': ['get', 'color'],
          'line-width': ['get', 'lineWidth'],
          'line-opacity': ['get', 'lineOpacity'],
        },
      },
      firstLabelLayerId,
    );
  }

  if (!map.getLayer('apptaxi-zones-outline-inactive')) {
    map.addLayer(
      {
        id: 'apptaxi-zones-outline-inactive',
        type: 'line',
        source: ZONES_SOURCE_ID,
        filter: ['==', ['get', 'isActive'], false],
        paint: {
          'line-color': ['get', 'color'],
          'line-width': ['get', 'lineWidth'],
          'line-opacity': ['get', 'lineOpacity'],
          'line-dasharray': [3, 3],
        },
      },
      firstLabelLayerId,
    );
  }

  if (!map.getSource(DRAFT_SOURCE_ID)) {
    map.addSource(DRAFT_SOURCE_ID, {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    });
  }

  if (!map.getLayer('apptaxi-draft-fill')) {
    map.addLayer({
      id: 'apptaxi-draft-fill',
      type: 'fill',
      source: DRAFT_SOURCE_ID,
      filter: ['==', ['geometry-type'], 'Polygon'],
      paint: {
        'fill-color': ['get', 'color'],
        'fill-opacity': 0.28,
      },
    });
  }

  if (!map.getLayer('apptaxi-draft-line')) {
    map.addLayer({
      id: 'apptaxi-draft-line',
      type: 'line',
      source: DRAFT_SOURCE_ID,
      paint: {
        'line-color': ['get', 'color'],
        'line-width': 2.5,
        'line-dasharray': [3, 2],
      },
    });
  }
}

export function ZonesMapLibreCanvas({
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
}: ZonesMapLibreCanvasProps) {
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const mapConfigQuery = useQuery({
    queryKey: SYSTEM_MAP_QUERY_KEY,
    queryFn: () => systemSettingsApi.getMapConfig(),
    staleTime: 5 * 60_000,
    retry: MAX_MAP_RECOVERY_ATTEMPTS,
    retryDelay: (attempt) => Math.min(800 * attempt, 2500),
  });
  const mapConfig = mapConfigQuery.data ?? null;
  const mapConfigSettled = !mapConfigQuery.isLoading;
  const hasValidMapConfig = Boolean(mapConfig?.pmtilesUrl);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const labelMarkersRef = useRef<maplibregl.Marker[]>([]);
  const vertexMarkersRef = useRef<maplibregl.Marker[]>([]);
  const fittedScopeRef = useRef<string | null>(null);
  const appliedStyleKeyRef = useRef<string>('');
  const appliedThemeRef = useRef<'light' | 'dark'>(theme);
  const useLibertyFallbackRef = useRef<boolean>(false);
  const recoveryAttemptsRef = useRef<number>(0);
  const isRecoveringRef = useRef<boolean>(false);
  const hadErrorInCurrentLoadRef = useRef<boolean>(false);
  const recoveryTimerRef = useRef<number | null>(null);

  const [styleReady, setStyleReady] = useState(0);
  const [viewRevision, setViewRevision] = useState(0);
  const [mapLoadStatus, setMapLoadStatus] = useState<
    'ready' | 'recovering' | 'error'
  >('ready');
  const [recoveryAttempt, setRecoveryAttempt] = useState(0);
  const [hoveredZone, setHoveredZone] = useState<{
    zone: ZoneView;
    x: number;
    y: number;
  } | null>(null);

  const selectedZone = useMemo(
    () => zones.find((z) => z.id === selectedZoneId) ?? null,
    [zones, selectedZoneId],
  );

  // Refs estables para handlers de eventos MapLibre
  const modeRef = useRef(mode);
  const zonesRef = useRef(zones);
  const onAddPointRef = useRef(onAddPoint);
  const onUpdatePointRef = useRef(onUpdatePoint);
  const onRemovePointRef = useRef(onRemovePoint);
  const onClosePolygonRef = useRef(onClosePolygon);
  const onSelectZoneRef = useRef(onSelectZone);

  modeRef.current = mode;
  zonesRef.current = zones;
  onAddPointRef.current = onAddPoint;
  onUpdatePointRef.current = onUpdatePoint;
  onRemovePointRef.current = onRemovePoint;
  onClosePolygonRef.current = onClosePolygon;
  onSelectZoneRef.current = onSelectZone;

  const resolveMapStyle = useMemo(() => {
    const useProtomaps = Boolean(mapConfig?.pmtilesUrl);
    const key = useProtomaps
      ? `pmtiles:${mapConfig!.pmtilesUrl}|${mapConfig!.glyphsUrl ?? ''}|${mapConfig!.spritesUrl ?? ''}|${mapConfig!.maxZoom}|${mapConfig!.updatedAt}|${theme}`
      : `liberty:${theme}`;
    return {
      key,
      useLibertyFallback: !useProtomaps,
      buildStyle: (): string | maplibregl.StyleSpecification =>
        useProtomaps
          ? buildProtomapsStyle(mapConfig!, theme)
          : LIBERTY_STYLE_URL,
    };
  }, [mapConfig, theme]);

  const themeRef = useRef(theme);
  themeRef.current = theme;

  const runRecoveryAttempt = useCallback(() => {
    if (isRecoveringRef.current) return;

    const nextAttempt = recoveryAttemptsRef.current + 1;
    if (nextAttempt > MAX_MAP_RECOVERY_ATTEMPTS) {
      setMapLoadStatus('error');
      return;
    }

    isRecoveringRef.current = true;
    recoveryAttemptsRef.current = nextAttempt;
    setRecoveryAttempt(nextAttempt);
    setMapLoadStatus('recovering');

    const delayMs = Math.min(700 * nextAttempt, 2500);
    recoveryTimerRef.current = window.setTimeout(async () => {
      try {
        const freshConfig = await systemSettingsApi.getMapConfig({
          refresh: true,
        });
        queryClient.setQueryData(SYSTEM_MAP_QUERY_KEY, freshConfig);

        const map = mapRef.current;
        if (map && freshConfig.pmtilesUrl) {
          hadErrorInCurrentLoadRef.current = false;
          const nextKey = `pmtiles:${freshConfig.pmtilesUrl}|${freshConfig.glyphsUrl ?? ''}|${freshConfig.spritesUrl ?? ''}|${freshConfig.maxZoom}|${freshConfig.updatedAt}|${themeRef.current}|retry:${nextAttempt}`;
          appliedStyleKeyRef.current = nextKey;
          appliedThemeRef.current = themeRef.current;
          useLibertyFallbackRef.current = false;
          map.setStyle(buildProtomapsStyle(freshConfig, themeRef.current));
        } else if (!freshConfig.pmtilesUrl) {
          throw new Error('Mapa no configurado');
        }
        isRecoveringRef.current = false;
      } catch {
        isRecoveringRef.current = false;
        if (recoveryAttemptsRef.current >= MAX_MAP_RECOVERY_ATTEMPTS) {
          setMapLoadStatus('error');
        } else {
          runRecoveryAttempt();
        }
      }
    }, delayMs);
  }, [queryClient]);

  const runRecoveryAttemptRef = useRef(runRecoveryAttempt);
  runRecoveryAttemptRef.current = runRecoveryAttempt;

  const handleManualRetry = useCallback(async () => {
    if (recoveryTimerRef.current !== null) {
      window.clearTimeout(recoveryTimerRef.current);
      recoveryTimerRef.current = null;
    }
    isRecoveringRef.current = false;
    recoveryAttemptsRef.current = 0;
    hadErrorInCurrentLoadRef.current = false;
    setRecoveryAttempt(1);
    setMapLoadStatus('recovering');

    try {
      const freshConfig = await systemSettingsApi.getMapConfig({
        refresh: true,
      });
      queryClient.setQueryData(SYSTEM_MAP_QUERY_KEY, freshConfig);
      if (!freshConfig.pmtilesUrl) {
        setMapLoadStatus('error');
        return;
      }
      const map = mapRef.current;
      if (map) {
        appliedStyleKeyRef.current = `pmtiles:${freshConfig.pmtilesUrl}|${freshConfig.glyphsUrl ?? ''}|${freshConfig.spritesUrl ?? ''}|${freshConfig.maxZoom}|${freshConfig.updatedAt}|${themeRef.current}|manual:${Date.now()}`;
        appliedThemeRef.current = themeRef.current;
        useLibertyFallbackRef.current = false;
        map.setStyle(buildProtomapsStyle(freshConfig, themeRef.current));
      } else {
        setMapLoadStatus('ready');
      }
    } catch {
      setMapLoadStatus('error');
    }
  }, [queryClient]);

  // Inicialización del mapa MapLibre GL (espera la config PMTiles del backend)
  useEffect(() => {
    if (!mapConfigSettled || !hasValidMapConfig) return;
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    appliedThemeRef.current = theme;
    appliedStyleKeyRef.current = resolveMapStyle.key;
    useLibertyFallbackRef.current = resolveMapStyle.useLibertyFallback;
    hadErrorInCurrentLoadRef.current = false;

    const map = new maplibregl.Map({
      container,
      style: resolveMapStyle.buildStyle(),
      center: [defaultCenter.lng, defaultCenter.lat],
      zoom: 13.5,
      attributionControl: { compact: true },
    });

    map.on('style.load', () => {
      ensureCustomLayers(
        map,
        appliedThemeRef.current,
        useLibertyFallbackRef.current,
      );
      setStyleReady((n) => n + 1);
    });

    map.on('idle', () => {
      if (!hadErrorInCurrentLoadRef.current && !isRecoveringRef.current) {
        recoveryAttemptsRef.current = 0;
        setRecoveryAttempt(0);
        setMapLoadStatus('ready');
      }
    });

    map.on('error', (event) => {
      const sourceId = (event as { sourceId?: string }).sourceId;
      const errObj = event.error as
        | { status?: number; message?: string }
        | undefined;
      const msg = (errObj?.message ?? '').toLowerCase();
      const status = errObj?.status;
      const isSourceOrTileError =
        sourceId === 'protomaps' ||
        status === 403 ||
        status === 404 ||
        status === 500 ||
        status === 502 ||
        status === 503 ||
        msg.includes('pmtiles') ||
        msg.includes('failed to fetch') ||
        msg.includes('network') ||
        msg.includes('http') ||
        msg.includes('sprite') ||
        msg.includes('glyph');

      if (isSourceOrTileError) {
        hadErrorInCurrentLoadRef.current = true;
        runRecoveryAttemptRef.current();
      }
    });

    const bumpView = () => setViewRevision((n) => n + 1);
    map.on('zoomend', bumpView);
    map.on('moveend', bumpView);

    map.on('click', (event) => {
      if (modeRef.current === 'drawing' || modeRef.current === 'editing-geometry') {
        onAddPointRef.current({
          lat: Number(event.lngLat.lat.toFixed(6)),
          lng: Number(event.lngLat.lng.toFixed(6)),
        });
        return;
      }

      const features = map.getLayer('apptaxi-zones-fill')
        ? map.queryRenderedFeatures(event.point, {
            layers: ['apptaxi-zones-fill'],
          })
        : [];

      if (features.length > 0) {
        const zoneId = features[0].properties?.id as string | undefined;
        const found = zonesRef.current.find((z) => z.id === zoneId) ?? null;
        onSelectZoneRef.current(found);
      } else {
        onSelectZoneRef.current(null);
      }
    });

    map.on('mousemove', (event) => {
      if (modeRef.current !== 'idle' || !map.getLayer('apptaxi-zones-fill')) {
        setHoveredZone(null);
        return;
      }
      const features = map.queryRenderedFeatures(event.point, {
        layers: ['apptaxi-zones-fill'],
      });
      if (features.length > 0) {
        map.getCanvas().style.cursor = 'pointer';
        const zoneId = features[0].properties?.id as string | undefined;
        const found = zonesRef.current.find((z) => z.id === zoneId) ?? null;
        if (found) {
          setHoveredZone({ zone: found, x: event.point.x, y: event.point.y });
          return;
        }
      } else {
        map.getCanvas().style.cursor = '';
      }
      setHoveredZone(null);
    });

    map.on('mouseout', () => setHoveredZone(null));

    const resizeObserver = new ResizeObserver(() => {
      map.resize();
    });
    resizeObserver.observe(container);

    mapRef.current = map;

    return () => {
      resizeObserver.disconnect();
      labelMarkersRef.current.forEach((m) => m.remove());
      labelMarkersRef.current = [];
      vertexMarkersRef.current.forEach((m) => m.remove());
      vertexMarkersRef.current = [];
      if (recoveryTimerRef.current !== null) {
        window.clearTimeout(recoveryTimerRef.current);
        recoveryTimerRef.current = null;
      }
      isRecoveringRef.current = false;
      map.remove();
      mapRef.current = null;
      appliedStyleKeyRef.current = '';
    };
  }, [mapConfigSettled, hasValidMapConfig]);

  // Reaplica el estilo PMTiles al cambiar de tema o configuración de mapa
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapConfigSettled || !hasValidMapConfig) return;
    if (appliedStyleKeyRef.current === resolveMapStyle.key) return;
    hadErrorInCurrentLoadRef.current = false;
    appliedThemeRef.current = theme;
    appliedStyleKeyRef.current = resolveMapStyle.key;
    useLibertyFallbackRef.current = resolveMapStyle.useLibertyFallback;
    map.setStyle(resolveMapStyle.buildStyle());
  }, [mapConfigSettled, hasValidMapConfig, resolveMapStyle, theme]);

  // Cursor en modo dibujo/edición
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.getCanvas().style.cursor = mode === 'idle' ? '' : 'crosshair';
    if (mode !== 'idle') setHoveredZone(null);
  }, [mode]);

  // Auto-encuadre por sucursal
  useEffect(() => {
    const map = mapRef.current;
    if (!map || mode !== 'idle' || styleReady === 0) return;

    const scopeSignature = `${branchScopeKey}:${zones.length > 0 ? 'has-zones' : 'empty'}`;
    if (fittedScopeRef.current === scopeSignature) return;

    if (zones.length > 0) {
      const bounds = new maplibregl.LngLatBounds();
      let count = 0;
      for (const zone of zones) {
        for (const pt of zone.coordinates) {
          bounds.extend([pt.lng, pt.lat]);
          count++;
        }
      }
      if (count >= 3) {
        map.fitBounds(bounds, { padding: 48, maxZoom: 15, duration: 500 });
        fittedScopeRef.current = scopeSignature;
      }
    } else {
      map.easeTo({
        center: [defaultCenter.lng, defaultCenter.lat],
        zoom: 13,
        duration: 500,
      });
      fittedScopeRef.current = scopeSignature;
    }
  }, [zones, branchScopeKey, defaultCenter.lat, defaultCenter.lng, mode, styleReady]);

  // Enfoque suave cuando se presiona "Centrar en mapa"
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusRequest) return;

    const { zone } = focusRequest;
    if (zone.coordinates.length >= 3) {
      const bounds = new maplibregl.LngLatBounds();
      for (const pt of zone.coordinates) {
        bounds.extend([pt.lng, pt.lat]);
      }
      map.fitBounds(bounds, { padding: 72, maxZoom: 16, duration: 650 });
    } else {
      map.flyTo({
        center: [zone.center.lng, zone.center.lat],
        zoom: 15,
        duration: 650,
      });
    }
  }, [focusRequest]);

  // Actualiza GeoJSON de polígonos y etiquetas sin colisión
  useEffect(() => {
    const map = mapRef.current;
    if (!map || styleReady === 0) return;

    const source = map.getSource(ZONES_SOURCE_ID) as
      | maplibregl.GeoJSONSource
      | undefined;
    if (source) {
      source.setData(
        buildZonesGeoJson(zones, selectedZoneId, mode, editingZoneId),
      );
    }

    // Reconstruye etiquetas de zona sin superposición
    labelMarkersRef.current.forEach((m) => m.remove());
    labelMarkersRef.current = [];

    const currentZoom = map.getZoom();
    const placedRects: ScreenRect[] = [];

    const prioritized = [...zones].sort((a, b) => {
      if (a.id === selectedZoneId) return -1;
      if (b.id === selectedZoneId) return 1;
      return (b.areaSqm || 0) - (a.areaSqm || 0);
    });

    for (const zone of prioritized) {
      if (mode === 'editing-geometry' && zone.id === editingZoneId) continue;
      if (zone.coordinates.length < 3) continue;

      const isSelected = zone.id === selectedZoneId && mode === 'idle';

      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const pt of zone.coordinates) {
        const px = map.project([pt.lng, pt.lat]);
        if (px.x < minX) minX = px.x;
        if (px.x > maxX) maxX = px.x;
        if (px.y < minY) minY = px.y;
        if (px.y > maxY) maxY = px.y;
      }

      const polyWidth = maxX - minX;
      const polyHeight = maxY - minY;
      const centerPx = map.project([zone.center.lng, zone.center.lat]);

      const estWidth = Math.min(148, Math.max(54, zone.name.length * 6.8 + 24));
      const estHeight = 22;
      const rect: ScreenRect = {
        left: centerPx.x - estWidth / 2,
        top: centerPx.y - estHeight / 2,
        right: centerPx.x + estWidth / 2,
        bottom: centerPx.y + estHeight / 2,
      };

      const fits = currentZoom >= 12.5 && polyWidth >= 56 && polyHeight >= 26;
      const collides = placedRects.some((r) => rectsOverlap(r, rect, 6));

      if (!isSelected && (!fits || collides)) continue;
      placedRects.push(rect);

      const el = document.createElement('div');
      el.className = cn(
        'apptaxi-zone-label pointer-events-none select-none',
        isSelected && 'apptaxi-zone-label--selected',
        !zone.isActive && 'apptaxi-zone-label--inactive',
      );

      const dot = document.createElement('span');
      dot.className = 'apptaxi-zone-label-dot';
      dot.style.backgroundColor = zone.color;

      const text = document.createElement('span');
      text.className = 'apptaxi-zone-label-text';
      text.textContent = zone.name;

      el.appendChild(dot);
      el.appendChild(text);

      const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([zone.center.lng, zone.center.lat])
        .addTo(map);

      labelMarkersRef.current.push(marker);
    }
  }, [zones, selectedZoneId, mode, editingZoneId, styleReady, viewRevision]);

  // Actualiza GeoJSON y vértices del borrador (dibujo / edición)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || styleReady === 0) return;

    const source = map.getSource(DRAFT_SOURCE_ID) as
      | maplibregl.GeoJSONSource
      | undefined;
    if (source) {
      source.setData(
        mode === 'idle'
          ? { type: 'FeatureCollection', features: [] }
          : buildDraftGeoJson(draftPoints, draftColor),
      );
    }

    vertexMarkersRef.current.forEach((m) => m.remove());
    vertexMarkersRef.current = [];

    if (mode === 'idle' || draftPoints.length === 0) return;

    const livePoints = draftPoints.map((pt) => ({ ...pt }));

    livePoints.forEach((pt, idx) => {
      const isFirstClosable =
        mode === 'drawing' && idx === 0 && livePoints.length >= 3;
      const isEditable = mode === 'editing-geometry';

      const el = document.createElement('div');
      el.className = isEditable
        ? 'apptaxi-vertex-dot apptaxi-vertex-dot--editable'
        : isFirstClosable
          ? 'apptaxi-vertex-dot apptaxi-vertex-dot--first'
          : 'apptaxi-vertex-dot';

      let wasDragged = false;

      if (isFirstClosable) {
        el.title = 'Clic para guardar zona · Arrastra para mover';
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          if (!wasDragged) {
            onClosePolygonRef.current();
          }
        });
      }

      el.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const minPoints = mode === 'editing-geometry' ? 3 : 1;
        if (livePoints.length > minPoints) {
          onRemovePointRef.current(idx);
        }
      });

      const marker = new maplibregl.Marker({
        element: el,
        draggable: true,
        anchor: 'center',
      })
        .setLngLat([pt.lng, pt.lat])
        .addTo(map);

      marker.on('dragstart', () => {
        wasDragged = true;
      });

      marker.on('drag', () => {
        const pos = marker.getLngLat();
        livePoints[idx] = {
          lat: Number(pos.lat.toFixed(6)),
          lng: Number(pos.lng.toFixed(6)),
        };
        if (source) {
          source.setData(buildDraftGeoJson(livePoints, draftColor));
        }
      });

      marker.on('dragend', () => {
        const pos = marker.getLngLat();
        onUpdatePointRef.current(idx, {
          lat: Number(pos.lat.toFixed(6)),
          lng: Number(pos.lng.toFixed(6)),
        });
        window.setTimeout(() => {
          wasDragged = false;
        }, 50);
      });

      vertexMarkersRef.current.push(marker);
    });
  }, [mode, draftPoints, draftColor, styleReady]);

  const handleZoomIn = () => mapRef.current?.zoomIn({ duration: 250 });
  const handleZoomOut = () => mapRef.current?.zoomOut({ duration: 250 });
  const canSave = draftPoints.length >= 3 && !isSaving;

  return (
    <div
      className={cn(
        'apptaxi-zones-map relative h-full w-full overflow-hidden rounded-b-[24px]',
        mode !== 'idle' && 'is-drawing',
        theme === 'dark' && 'is-dark-tiles',
      )}
    >
      <div
        ref={containerRef}
        className="h-full w-full"
        aria-label="Mapa vectorial interactivo de zonas"
      />

      {/* Tooltip flotante al pasar el cursor sobre cualquier zona */}
      {mode === 'idle' &&
        hoveredZone &&
        hoveredZone.zone.id !== selectedZoneId && (
          <div
            className="pointer-events-none absolute z-[402] -translate-x-1/2 -translate-y-[145%]"
            style={{ left: hoveredZone.x, top: hoveredZone.y }}
          >
            <span className="apptaxi-zone-label">
              <span
                className="apptaxi-zone-label-dot"
                style={{ backgroundColor: hoveredZone.zone.color }}
              />
              <span className="apptaxi-zone-label-text">
                {hoveredZone.zone.name}
              </span>
            </span>
          </div>
        )}

      {/* Controles de zoom */}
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

      {/* Selector desplegable de capas */}
      <MapLayerSelector value={mapStyle} onChange={onMapStyleChange} />

      {/* Indicador discreto de autorecuperación */}
      {mapLoadStatus === 'recovering' && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none absolute left-1/2 top-4 z-[415] flex -translate-x-1/2 items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)]/95 px-4 py-2 text-xs font-medium text-[var(--text-primary)] shadow-[var(--glass-shadow)] backdrop-blur-md"
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent-periwinkle)]" />
          <span>
            Reconectando mapa ({recoveryAttempt}/{MAX_MAP_RECOVERY_ATTEMPTS})...
          </span>
        </div>
      )}

      {/* Estado de error controlado tras agotar reintentos o fallo de configuración */}
      {(mapLoadStatus === 'error' ||
        (mapConfigSettled && !hasValidMapConfig)) && (
        <div
          role="alert"
          className="absolute inset-0 z-[415] flex items-center justify-center bg-[var(--bg-card-subtle)]/90 p-6 backdrop-blur-xs"
        >
          <div className="bento-card flex max-w-sm flex-col items-center rounded-[24px] p-6 text-center shadow-[var(--shadow-modal)]">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--status-warning-bg)] text-[var(--status-warning-text)]">
              <AlertTriangle className="h-6 w-6" strokeWidth={1.9} />
            </span>
            <h3 className="mt-4 text-[16px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              Error al cargar el mapa
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              No se pudo cargar el mapa en este momento. Inténtalo nuevamente
              más tarde o cambia a otra vista desde el selector de capas.
            </p>
            <button
              type="button"
              onClick={handleManualRetry}
              className="mt-5 inline-flex h-9 cursor-pointer items-center gap-2 rounded-full bg-[var(--action-primary-bg)] px-4 text-xs font-semibold text-[var(--action-primary-ink)] transition hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
            >
              <RefreshCw className="h-3.5 w-3.5" strokeWidth={2} />
              <span>Reintentar</span>
            </button>
          </div>
        </div>
      )}

      {/* HUD flotante obsidiana durante dibujo o edición */}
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
