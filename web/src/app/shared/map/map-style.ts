import type {
  DataDrivenPropertyValueSpecification,
  ExpressionSpecification,
  LayerSpecification,
  StyleSpecification,
} from 'maplibre-gl';
import { Mood } from './map-view';

const TILES = 'https://tiles.openfreemap.org/planet';
const GLYPHS = 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf';
const ATTRIBUTION =
  '<a href="https://openfreemap.org">OpenFreeMap</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

export const REACH_SOURCE = 'reach';
export const TILE_SOURCE = 'tiles';
export const LANDMARKS = 'poi';
export const STREET_NAMES = 'transportation_name';

interface Palette {
  land: string;
  town: string;
  green: string;
  sand: string;
  water: string;
  road: string;
  mainRoad: string;
  rail: string;
  building: string;
  text: string;
  halo: string;
  reach: string;
}

const NIGHT: Palette = {
  land: '#101114',
  town: '#131418',
  green: '#14211b',
  sand: '#1f1d18',
  water: '#0b1a2b',
  road: '#282a31',
  mainRoad: '#3d4049',
  rail: '#1f2127',
  building: '#22242a',
  text: '#9b9da8',
  halo: '#101114',
  reach: '#6e9bff',
};

const PALETTES: Record<Mood, Palette> = {
  day: {
    land: '#f4f4f6',
    town: '#f0f0f3',
    green: '#dcefdd',
    sand: '#f7f0dc',
    water: '#bcdcf5',
    road: '#ffffff',
    mainRoad: '#ffffff',
    rail: '#dcdce2',
    building: '#e6e6eb',
    text: '#6a6a73',
    halo: '#ffffff',
    reach: '#1f5eff',
  },
  night: NIGHT,
  // The same night, seen from above, with the street lights on. Names would get in the way of words.
  arrival: {
    ...NIGHT,
    road: '#3a332b',
    mainRoad: '#a87a45',
    building: '#26272d',
    text: 'rgba(0, 0, 0, 0)',
    halo: 'rgba(0, 0, 0, 0)',
  },
};

/** Grows with the zoom, the way streets do. */
const width = (city: number, street: number): DataDrivenPropertyValueSpecification<number> => [
  'interpolate',
  ['exponential', 1.6],
  ['zoom'],
  9,
  city * 0.35,
  13,
  city,
  17,
  street,
];
const isOneOf = (...classes: string[]): ExpressionSpecification => [
  'match',
  ['get', 'class'],
  classes,
  true,
  false,
];
const NAME: ExpressionSpecification = ['coalesce', ['get', 'name:latin'], ['get', 'name']];

function layersFor(colors: Palette): LayerSpecification[] {
  const tiles = { source: 'tiles' };
  const line = { 'line-cap': 'round', 'line-join': 'round' } as const;

  return [
    { id: 'land', type: 'background', paint: { 'background-color': colors.land } },
    {
      id: 'town',
      type: 'fill',
      ...tiles,
      'source-layer': 'landuse',
      filter: isOneOf('residential', 'commercial', 'industrial', 'retail'),
      paint: { 'fill-color': colors.town },
    },
    {
      id: 'green',
      type: 'fill',
      ...tiles,
      'source-layer': 'landcover',
      filter: isOneOf('grass', 'wood'),
      paint: { 'fill-color': colors.green, 'fill-opacity': 0.8 },
    },
    {
      id: 'park',
      type: 'fill',
      ...tiles,
      'source-layer': 'park',
      paint: { 'fill-color': colors.green, 'fill-opacity': 0.8 },
    },
    {
      id: 'sand',
      type: 'fill',
      ...tiles,
      'source-layer': 'landcover',
      filter: isOneOf('sand'),
      paint: { 'fill-color': colors.sand },
    },
    {
      id: 'water',
      type: 'fill',
      ...tiles,
      'source-layer': 'water',
      paint: { 'fill-color': colors.water },
    },
    {
      id: 'river',
      type: 'line',
      ...tiles,
      'source-layer': 'waterway',
      layout: line,
      paint: { 'line-color': colors.water, 'line-width': width(1, 6) },
    },
    {
      id: 'rail',
      type: 'line',
      ...tiles,
      'source-layer': 'transportation',
      filter: isOneOf('rail', 'transit'),
      minzoom: 11,
      paint: { 'line-color': colors.rail, 'line-width': width(0.8, 3) },
    },
    {
      id: 'path',
      type: 'line',
      ...tiles,
      'source-layer': 'transportation',
      filter: isOneOf('path', 'service', 'track'),
      minzoom: 14.5,
      layout: line,
      paint: { 'line-color': colors.road, 'line-width': width(0.5, 5) },
    },
    {
      id: 'street',
      type: 'line',
      ...tiles,
      'source-layer': 'transportation',
      filter: isOneOf('minor', 'tertiary'),
      minzoom: 11.5,
      layout: line,
      paint: { 'line-color': colors.road, 'line-width': width(1.1, 14) },
    },
    {
      id: 'avenue',
      type: 'line',
      ...tiles,
      'source-layer': 'transportation',
      filter: isOneOf('primary', 'secondary', 'trunk', 'motorway'),
      layout: line,
      paint: { 'line-color': colors.mainRoad, 'line-width': width(2, 20) },
    },
    {
      id: 'reach-area',
      type: 'fill',
      source: REACH_SOURCE,
      paint: { 'fill-color': colors.reach, 'fill-opacity': 0.05 },
    },
    {
      id: 'reach-edge',
      type: 'line',
      source: REACH_SOURCE,
      paint: {
        'line-color': colors.reach,
        'line-width': 1.5,
        'line-opacity': 0.4,
      },
      layout: { 'line-cap': 'round' },
    },
    {
      id: 'building',
      type: 'fill-extrusion',
      ...tiles,
      'source-layer': 'building',
      minzoom: 13.5,
      paint: {
        'fill-extrusion-color': colors.building,
        'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 6],
        'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
        'fill-extrusion-opacity': 0.75,
      },
    },
    {
      id: 'street-name',
      type: 'symbol',
      ...tiles,
      'source-layer': STREET_NAMES,
      minzoom: 14,
      layout: {
        'symbol-placement': 'line',
        'text-field': NAME,
        'text-font': ['Noto Sans Regular'],
        'text-size': 11,
      },
      paint: { 'text-color': colors.text, 'text-halo-color': colors.halo, 'text-halo-width': 1.5 },
    },
    {
      id: 'landmark-name',
      type: 'symbol',
      ...tiles,
      'source-layer': LANDMARKS,
      minzoom: 16,
      filter: ['<=', ['get', 'rank'], 6],
      layout: {
        'text-field': NAME,
        'text-font': ['Noto Sans Regular'],
        'text-size': 11,
        'text-max-width': 8,
      },
      paint: { 'text-color': colors.text, 'text-halo-color': colors.halo, 'text-halo-width': 1.5 },
    },
    {
      id: 'place-name',
      type: 'symbol',
      ...tiles,
      'source-layer': 'place',
      filter: isOneOf('city', 'town', 'suburb', 'neighbourhood', 'village'),
      layout: {
        'text-field': NAME,
        'text-font': ['Noto Sans Bold'],
        'text-size': ['match', ['get', 'class'], 'city', 17, 'town', 14, 12],
        'text-max-width': 8,
        'symbol-sort-key': ['coalesce', ['get', 'rank'], 99],
      },
      paint: { 'text-color': colors.text, 'text-halo-color': colors.halo, 'text-halo-width': 1.8 },
    },
  ];
}

/**
 * The city in our colours. Borders are left out on purpose: they are of no use here, and maps do not
 * agree on all of them.
 */
export function mapStyle(mood: Mood): StyleSpecification {
  return {
    version: 8,
    glyphs: GLYPHS,
    transition: { duration: 900, delay: 0 },
    sources: {
      tiles: { type: 'vector', url: TILES, attribution: ATTRIBUTION },
      [REACH_SOURCE]: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
    },
    light: { anchor: 'viewport', color: '#ffffff', intensity: 0.18 },
    layers: layersFor(PALETTES[mood]),
  };
}

/** What to repaint to go to another mood, one property at a time so that the colours can fade. */
export function repaint(mood: Mood): { layer: string; property: string; value: string }[] {
  return layersFor(PALETTES[mood]).flatMap(({ id, paint }) =>
    Object.entries(paint ?? {})
      .filter((entry): entry is [string, string] => entry[0].endsWith('-color'))
      .map(([property, value]) => ({ layer: id, property, value })),
  );
}
