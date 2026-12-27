import { Injectable, inject } from '@angular/core';
import { EMPTY, Observable, catchError, concat, finalize, of, tap } from 'rxjs';
import { Toaster } from '../toast/toaster';
import { LikeState, Question } from './models';
import { QuestionsApi } from './questions-api';

@Injectable({ providedIn: 'root' })
export class Likes {
  private readonly api = inject(QuestionsApi);
  private readonly toaster = inject(Toaster);
  private readonly pending = new Set<string>();

  /**
   * Emits the expected state right away, so the heart answers the click, then what the server
   * says. If the request fails, emits the original state again and tells the user.
   *
   * Emits nothing while the previous click on the same question is being saved: two requests on
   * their way at once could arrive in the wrong order.
   */
  toggle({ id, liked, likesCount }: Question): Observable<LikeState> {
    if (this.pending.has(id)) {
      return EMPTY;
    }
    this.pending.add(id);

    const expected = { liked: !liked, likesCount: likesCount + (liked ? -1 : 1) };
    const request = liked ? this.api.unlike(id) : this.api.like(id);

    return concat(
      of(expected),
      request.pipe(tap((state) => state.liked && this.toaster.show('Added to your favorites.'))),
    ).pipe(
      catchError(() => {
        this.toaster.show('Your like was not saved. Try again.');
        return of({ liked, likesCount });
      }),
      finalize(() => this.pending.delete(id)),
    );
  }
}
