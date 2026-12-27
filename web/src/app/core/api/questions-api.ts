import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { GeoPoint } from '../location/geo-point';
import { Answer, LikeState, Question, QuestionDraft, QuestionPage } from './models';

@Injectable({ providedIn: 'root' })
export class QuestionsApi {
  private readonly http = inject(HttpClient);

  /** Questions sorted by distance. Without a radius, all of them. */
  nearby(position: GeoPoint, radiusKm: number | null, page: number): Observable<QuestionPage> {
    let params = withPosition(position).set('page', page);
    if (radiusKm !== null) {
      params = params.set('radius_km', radiusKm);
    }
    return this.http.get<QuestionPage>('/api/v1/questions', { params });
  }

  favorites(position: GeoPoint | null, page: number): Observable<QuestionPage> {
    const params = withPosition(position).set('page', page);
    return this.http.get<QuestionPage>('/api/v1/favorites', { params });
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
