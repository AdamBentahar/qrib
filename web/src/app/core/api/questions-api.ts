import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { GeoPoint } from '../location/geo-point';
import { Answer, LikeState, PageCursor, Question, QuestionDraft, QuestionPage } from './models';

interface ListBody<Meta> {
  questions: Question[];
  meta: Meta;
}

@Injectable({ providedIn: 'root' })
export class QuestionsApi {
  private readonly http = inject(HttpClient);

  /** Questions sorted by distance. Without a radius, all of them. */
  nearby(
    position: GeoPoint,
    radiusKm: number | null,
    page: PageCursor | null,
  ): Observable<QuestionPage> {
    let params = withPosition(position);
    if (radiusKm !== null) {
      params = params.set('radius_km', radiusKm);
    }
    if (page !== null) {
      params = params.set('page', page);
    }
    return this.http
      .get<ListBody<{ nextPage: number | null }>>('/api/v1/questions', { params })
      .pipe(map(({ questions, meta }) => ({ questions, next: meta.nextPage })));
  }

  /** The questions the user liked, most recently liked first. */
  favorites(position: GeoPoint | null, before: PageCursor | null): Observable<QuestionPage> {
    let params = withPosition(position);
    if (before !== null) {
      params = params.set('before', before);
    }
    return this.http
      .get<ListBody<{ nextBefore: string | null }>>('/api/v1/favorites', { params })
      .pipe(map(({ questions, meta }) => ({ questions, next: meta.nextBefore })));
  }

  find(id: string, position: GeoPoint | null): Observable<Question> {
    return this.http
      .get<{ question: Question }>(questionUrl(id), { params: withPosition(position) })
      .pipe(map(({ question }) => question));
  }

  create(question: QuestionDraft): Observable<Question> {
    return this.http
      .post<{ question: Question }>('/api/v1/questions', { question })
      .pipe(map((body) => body.question));
  }

  like(id: string): Observable<LikeState> {
    return this.http
      .put<{ like: LikeState }>(`${questionUrl(id)}/like`, null)
      .pipe(map(({ like }) => like));
  }

  unlike(id: string): Observable<LikeState> {
    return this.http
      .delete<{ like: LikeState }>(`${questionUrl(id)}/like`)
      .pipe(map(({ like }) => like));
  }

  answers(questionId: string): Observable<Answer[]> {
    return this.http
      .get<{ answers: Answer[] }>(`${questionUrl(questionId)}/answers`)
      .pipe(map(({ answers }) => answers));
  }

  answer(questionId: string, content: string, location: GeoPoint | null): Observable<Answer> {
    return this.http
      .post<{ answer: Answer }>(`${questionUrl(questionId)}/answers`, {
        answer: { content, location },
      })
      .pipe(map(({ answer }) => answer));
  }
}

function questionUrl(id: string): string {
  return `/api/v1/questions/${encodeURIComponent(id)}`;
}

function withPosition(position: GeoPoint | null): HttpParams {
  return position
    ? new HttpParams({ fromObject: { latitude: position.latitude, longitude: position.longitude } })
    : new HttpParams();
}
