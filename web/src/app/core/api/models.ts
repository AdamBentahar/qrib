import { GeoPoint } from '../location/geo-point';

/** The signed-in user. */
export interface User {
  id: string;
  email: string;
  name: string;
  /** The number of the drawing that stands for them. */
  portrait: number;
}

export interface Author {
  id: string;
  name: string;
  portrait: number;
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
  /** Up to three, newest first. */
  latestAnswers: Answer[];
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
  /** What to ask the API for to get the following page. Null on the last one. */
  next: PageCursor | null;
}

/** A page number or an id, depending on the list. Only the API needs to understand it. */
export type PageCursor = string | number;

export interface Answer {
  id: string;
  content: string;
  /** Whoever answered was within this many metres of the place, in steps of 500. */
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
