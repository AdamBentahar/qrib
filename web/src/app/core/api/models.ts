import { GeoPoint } from '../location/geo-point';

/** The signed-in user. */
export interface User {
  id: string;
  email: string;
  name: string;
}

export interface Author {
  id: string;
  name: string;
}

export type AnswerRefusal = 'own_question' | 'location_required' | 'too_far';

export interface Question {
  id: string;
  title: string;
  content: string;
  placeName: string | null;
  location: GeoPoint;
  /** Metres from the viewer, or null when their position is unknown. */
  distanceM: number | null;
  author: Author;
  answersCount: number;
  likesCount: number;
  liked: boolean;
  answering: { allowed: boolean; reason: AnswerRefusal | null; message: string | null };
  createdAt: string;
}

export interface QuestionDraft {
  title: string;
  content: string;
  placeName: string;
  location: GeoPoint;
}

export interface QuestionPage {
  questions: Question[];
  meta: { page: number; nextPage: number | null };
}

export interface Answer {
  id: string;
  content: string;
  /** Metres between the question and whoever answered it, rounded up to the nearest hundred. */
  distanceM: number;
  author: Author;
  createdAt: string;
}

export interface LikeState {
  liked: boolean;
  likesCount: number;
}

export interface Settings {
  answerRadiusKm: number;
  googleMapsApiKey: string | null;
}
