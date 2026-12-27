import { Injectable, inject } from '@angular/core';
import { Observable, catchError, concat, of } from 'rxjs';
import { Toaster } from '../toast/toaster';
import { LikeState, Question } from './models';
import { QuestionsApi } from './questions-api';

@Injectable({ providedIn: 'root' })
export class Likes {
  private readonly api = inject(QuestionsApi);
  private readonly toaster = inject(Toaster);

  /**
   * Emits the expected state right away, so the heart answers the click, then what the server
   * says. If the request fails, emits the original state again and tells the user.
   */
  toggle({ id, liked, likesCount }: Question): Observable<LikeState> {
    const expected = { liked: !liked, likesCount: likesCount + (liked ? -1 : 1) };
    const request = liked ? this.api.unlike(id) : this.api.like(id);

    return concat(of(expected), request).pipe(
      catchError(() => {
        this.toaster.show('Your like was not saved. Try again.');
        return of({ liked, likesCount });
      }),
    );
  }
}
