import * as maplibregl from 'maplibre-gl';
import { Protocol } from 'pmtiles';
import {
  DARK,
  LIGHT,
  layers as protomapsLayers,
  type Flavor,
} from '@protomaps/basemaps';
import type { MapSystemSettingsResponse } from '../../system-settings/types/system-settings.types';

const DEFAULT_PROTOMAPS_GLYPHS =
  'https://protomaps.github.io/basemaps-assets/fonts/{fontstack}/{range}.pbf';

const DEFAULT_PROTOMAPS_SPRITES_BASE =
  'https://protomaps.github.io/basemaps-assets/sprites/v4';

/**
 * Resuelve la URL final de sprites según el tema activo (`light` | `dark`).
 * Soporta indistintamente:
 * - `null` -> fallback oficial de Protomaps
 * - Ruta plantilla: `.../sprites/v4/{theme}`
 * - Ruta base: `.../sprites/v4` (con o sin `/` final)
 * - Ruta con tema fijo: `.../sprites/v4/light` o `.../sprites/v4/dark`
 */
function resolveSpritesUrl(
  spritesUrl: string | null,
  theme: 'light' | 'dark',
): string {
  const raw = spritesUrl?.trim();
  if (!raw) {
    return `${DEFAULT_PROTOMAPS_SPRITES_BASE}/${theme}`;
  }
  if (raw.includes('{theme}')) {
    return raw.replaceAll('{theme}', theme);
  }
  const withoutTrailingSlash = raw.replace(/\/+$/, '');
  if (/\/(light|dark)$/i.test(withoutTrailingSlash)) {
    return withoutTrailingSlash.replace(/\/(light|dark)$/i, `/${theme}`);
  }
  return `${withoutTrailingSlash}/${theme}`;
}

let pmtilesProtocolRegistered = false;

/**
 * Registra el protocolo `pmtiles://` una única vez en MapLibre GL.
 */
export function ensurePmtilesProtocol(): void {
  if (pmtilesProtocolRegistered) return;
  const protocol = new Protocol();
  maplibregl.addProtocol('pmtiles', protocol.tile);
  pmtilesProtocolRegistered = true;
}

/**
 * Paleta clara inspirada en el estilo editorial cálido actual:
 * avenidas cálidas, parques suaves, agua celeste y etiquetas con halo blanco nítido.
 */
const APPTAXI_LIGHT_FLAVOR: Flavor = {
  ...LIGHT,
  background: '#efede8',
  earth: '#f6f4ef',
  park_a: '#d8eadb',
  park_b: '#c4e2ca',
  wood_a: '#d2e6d5',
  wood_b: '#bcdbc1',
  water: '#a5d8f3',
  buildings: '#e6e2d9',
  minor_service_casing: '#e2dfd7',
  minor_casing: '#dcd8cf',
  link_casing: '#e5c878',
  major_casing_early: '#e2c574',
  major_casing_late: '#e2c574',
  highway_casing_early: '#d9b154',
  highway_casing_late: '#d9b154',
  other: '#ffffff',
  minor_service: '#ffffff',
  minor_a: '#ffffff',
  minor_b: '#ffffff',
  link: '#fef3c7',
  major: '#fde68a',
  highway: '#fcd34d',
  bridges_major: '#fde68a',
  bridges_highway: '#fcd34d',
  roads_label_minor: '#3f3f46',
  roads_label_minor_halo: '#ffffff',
  roads_label_major: '#18181b',
  roads_label_major_halo: '#ffffff',
  subplace_label: '#27272a',
  subplace_label_halo: '#ffffff',
  city_label: '#09090b',
  city_label_halo: '#ffffff',
  state_label: '#3f3f46',
  state_label_halo: '#ffffff',
};

/**
 * Paleta oscura Obsidiana:
 * fondo carbón profundo, vías en escala plata/blanco suave para no competir
 * con los polígonos de zonas y etiquetas blancas con halo oscuro.
 */
const APPTAXI_DARK_FLAVOR: Flavor = {
  ...DARK,
  background: '#0c0d10',
  earth: '#111216',
  park_a: '#131b17',
  park_b: '#16211c',
  wood_a: '#131b17',
  wood_b: '#16211c',
  scrub_a: '#131918',
  scrub_b: '#151d1b',
  hospital: '#19161b',
  industrial: '#14161c',
  school: '#16171d',
  pedestrian: '#15161c',
  water: '#0f1d2c',
  buildings: '#17181d',
  boundaries: '#343742',
  railway: '#30323c',
  minor_service_casing: '#0b0c0f',
  minor_casing: '#0b0c0f',
  link_casing: '#0b0c0f',
  major_casing_early: '#0b0c0f',
  major_casing_late: '#0b0c0f',
  highway_casing_early: '#0b0c0f',
  highway_casing_late: '#0b0c0f',
  other: '#202228',
  minor_service: '#202228',
  minor_a: '#2c2e36',
  minor_b: '#353842',
  link: '#424550',
  major: '#565a68',
  highway: '#727786',
  tunnel_other: '#1c1e24',
  tunnel_minor: '#252730',
  tunnel_link: '#353842',
  tunnel_major: '#464a56',
  tunnel_highway: '#5b606e',
  bridges_other: '#262830',
  bridges_minor: '#343742',
  bridges_link: '#454854',
  bridges_major: '#5a5e6d',
  bridges_highway: '#767b8a',
  roads_label_minor: '#d4d4d8',
  roads_label_minor_halo: '#0b0c0e',
  roads_label_major: '#f4f4f5',
  roads_label_major_halo: '#0b0c0e',
  subplace_label: '#e4e4e7',
  subplace_label_halo: '#0b0c0e',
  city_label: '#ffffff',
  city_label_halo: '#0b0c0e',
  state_label: '#d4d4d8',
  state_label_halo: '#0b0c0e',
  country_label: '#e4e4e7',
  ocean_label: '#7dd3fc',
  address_label: '#a1a1aa',
  address_label_halo: '#0b0c0e',
};

/**
 * Construye la especificación de estilo MapLibre GL para el archivo `.pmtiles`
 * servido desde Cloudflare R2 (esquema Protomaps).
 *
 * Mientras `glyphsUrl` y `spritesUrl` lleguen `null` desde el backend, usa
 * los assets públicos de Protomaps; en cuanto se configuren en R2, los toma
 * automáticamente sin cambios en frontend.
 */
export function buildProtomapsStyle(
  config: MapSystemSettingsResponse,
  theme: 'light' | 'dark',
): maplibregl.StyleSpecification {
  ensurePmtilesProtocol();

  const flavor = theme === 'dark' ? APPTAXI_DARK_FLAVOR : APPTAXI_LIGHT_FLAVOR;
  const normalizedUrl = config.pmtilesUrl.startsWith('pmtiles://')
    ? config.pmtilesUrl
    : `pmtiles://${config.pmtilesUrl}`;

  const baseLayers = protomapsLayers('protomaps', flavor, {
    lang: 'es',
  }) as maplibregl.LayerSpecification[];

  const buildings3dLayer: maplibregl.LayerSpecification = {
    id: 'buildings_3d',
    type: 'fill-extrusion',
    source: 'protomaps',
    'source-layer': 'buildings',
    minzoom: 14,
    filter: ['in', ['get', 'kind'], ['literal', ['building', 'building_part']]],
    paint: {
      'fill-extrusion-color': theme === 'dark' ? '#1f222b' : '#ddd8cd',
      'fill-extrusion-height': [
        'interpolate',
        ['linear'],
        ['zoom'],
        14,
        0,
        14.6,
        ['coalesce', ['to-number', ['get', 'height']], 7],
      ],
      'fill-extrusion-base': [
        'coalesce',
        ['to-number', ['get', 'min_height']],
        0,
      ],
      'fill-extrusion-opacity': [
        'interpolate',
        ['linear'],
        ['zoom'],
        14,
        0,
        15,
        theme === 'dark' ? 0.78 : 0.72,
      ],
      'fill-extrusion-vertical-gradient': true,
    },
  };

  const buildingsIdx = baseLayers.findIndex((l) => l.id === 'buildings');
  const styleLayers =
    buildingsIdx >= 0
      ? [
          ...baseLayers.slice(0, buildingsIdx + 1),
          buildings3dLayer,
          ...baseLayers.slice(buildingsIdx + 1),
        ]
      : [...baseLayers, buildings3dLayer];

  return {
    version: 8,
    glyphs: config.glyphsUrl || DEFAULT_PROTOMAPS_GLYPHS,
    sprite: resolveSpritesUrl(config.spritesUrl, theme),
    sources: {
      protomaps: {
        type: 'vector',
        url: normalizedUrl,
        maxzoom: config.maxZoom,
        attribution:
          '<a href="https://protomaps.com">Protomaps</a> © <a href="https://openstreetmap.org/copyright">OpenStreetMap</a>',
      },
    },
    layers: styleLayers,
  };
}
