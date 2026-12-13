import type { DepartmentCode } from '../../../types/branch.types';
import type { ZoneCoordinate } from '../types/zone.types';

export interface ZoneColorPreset {
  hex: string;
  label: string;
}

/**
 * Paleta curada de colores de polígono para distinguir barrios vecinos sobre el mapa.
 * Estos valores corresponden únicamente al campo persistido `zone.color` del backend.
 */
export const ZONE_COLOR_PRESETS: readonly ZoneColorPreset[] = [
  { hex: '#EF4444', label: 'Rojo' },
  { hex: '#3B82F6', label: 'Azul' },
  { hex: '#F59E0B', label: 'Ámbar' },
  { hex: '#10B981', label: 'Esmeralda' },
  { hex: '#8B5CF6', label: 'Violeta' },
  { hex: '#EC4899', label: 'Rosa' },
  { hex: '#06B6D4', label: 'Cian' },
  { hex: '#F97316', label: 'Naranja' },
  { hex: '#84CC16', label: 'Lima' },
  { hex: '#6366F1', label: 'Índigo' },
] as const;

export const DEFAULT_ZONE_COLOR = ZONE_COLOR_PRESETS[1].hex;

export const DEPARTMENT_DEFAULT_CENTERS: Record<DepartmentCode, ZoneCoordinate> = {
  TJ: { lat: -21.5355, lng: -64.7296 },
  LP: { lat: -16.4897, lng: -68.1193 },
  CB: { lat: -17.3895, lng: -66.1568 },
  SC: { lat: -17.7833, lng: -63.1821 },
  OR: { lat: -17.9647, lng: -67.106 },
  PT: { lat: -19.5836, lng: -65.7531 },
  CH: { lat: -19.0196, lng: -65.2619 },
  BE: { lat: -14.8333, lng: -64.9 },
  PD: { lat: -11.0267, lng: -68.7692 },
};

/** Centro por defecto (Tarija, Bolivia) cuando no hay sucursal específica ni zonas cargadas. */
export const FALLBACK_MAP_CENTER: ZoneCoordinate = DEPARTMENT_DEFAULT_CENTERS.TJ;

export function formatAreaSqm(areaSqm: number): string {
  if (!Number.isFinite(areaSqm) || areaSqm <= 0) return '—';
  if (areaSqm >= 1_000_000) {
    return `${(areaSqm / 1_000_000).toFixed(2)} km²`;
  }
  if (areaSqm >= 10_000) {
    return `${(areaSqm / 10_000).toFixed(1)} ha`;
  }
  return `${Math.round(areaSqm).toLocaleString('es-BO')} m²`;
}

/**
 * Sugiere un color de la paleta que no se repita con las últimas zonas creadas.
 */
export function pickNextZoneColor(existingCount: number): string {
  return ZONE_COLOR_PRESETS[existingCount % ZONE_COLOR_PRESETS.length].hex;
}
