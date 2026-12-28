import { GeoPoint } from '../../core/location/geo-point';

interface Role extends GeoPoint {
  portrait: number;
  says: string;
}

/** Someone asks, and someone a few streets away knows. */
export interface Scene {
  question: Role;
  answer: Role;
}

/** Invented, like the people of the demo. They show what the app does better than a list would. */
export const SCENES: readonly Scene[] = [
  {
    question: {
      portrait: 25,
      says: 'Which pharmacy is open tonight?',
      latitude: 33.5915,
      longitude: -7.6235,
    },
    answer: {
      portrait: 13,
      says: 'The one on the corner, until 8 am',
      latitude: 33.5868,
      longitude: -7.6165,
    },
  },
  {
    question: {
      portrait: 39,
      says: 'A USB-C charger, for an hour?',
      latitude: 33.5862,
      longitude: -7.6228,
    },
    answer: {
      portrait: 30,
      says: 'Coming down in five minutes',
      latitude: 33.5925,
      longitude: -7.617,
    },
  },
  {
    question: {
      portrait: 40,
      says: 'شكون كيعرف شي خياط مزيان؟',
      latitude: 33.5938,
      longitude: -7.6205,
    },
    answer: {
      portrait: 9,
      says: 'كاين واحد مورا الجامع',
      latitude: 33.5882,
      longitude: -7.6258,
    },
  },
  {
    question: {
      portrait: 24,
      says: 'Anyone up for a run at 6:30?',
      latitude: 33.5889,
      longitude: -7.6142,
    },
    answer: {
      portrait: 16,
      says: 'Tuesdays, at the park gate. Come!',
      latitude: 33.5946,
      longitude: -7.6158,
    },
  },
];
