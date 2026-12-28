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

const PALETTES: Record<Mood, Palette> = {
  day: {
    land: '#f1f2fb',
    town: '#e9ebf9',
    green: '#c4efd3',
    sand: '#ffeec2',
    water: '#a9ccff',
    road: '#ffffff',
    mainRoad: '#ffe29a',
    rail: '#c9cee9',
    building: '#e4e7fa',
    text: '#474b75',
    halo: '#ffffff',
    reach: '#3347ff',
  },
  night: {
    land: '#2434dd',
    town: '#2032d6',
    green: '#1f49d4',
    sand: '#3c4ff0',
    water: '#1522a8',
    road: '#4b5dff',
    mainRoad: '#7c8bff',
    rail: '#3a4cf2',
    building: '#3245f3',
    // The night is a backdrop for words: names would get in their way.
    text: 'rgba(0, 0, 0, 0)',
    halo: 'rgba(0, 0, 0, 0)',
    reach: '#ffffff',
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
        'line-width': 2.5,
        'line-opacity': 0.55,
        'line-dasharray': [0.1, 2.5],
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
      'source-layer': 'transportation_name',
      minzoom: 14,
      layout: {
        'symbol-placement': 'line',
        'text-field': NAME,
        'text-font': ['Noto Sans Regular'],
        'text-size': 12,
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
    light: { anchor: 'viewport', color: '#ffffff', intensity: 0.22 },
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
