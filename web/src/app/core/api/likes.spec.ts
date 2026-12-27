import { TestBed } from '@angular/core/testing';
import { Observable, Subject, of, throwError } from 'rxjs';
import { Toaster } from '../toast/toaster';
import { Likes } from './likes';
import { LikeState, Question } from './models';
import { QuestionsApi } from './questions-api';

const question = { id: 'q1', liked: false, likesCount: 3 } as Question;

describe('Likes', () => {
  function statesWhen(like: () => Observable<LikeState>): LikeState[] {
    TestBed.configureTestingModule({ providers: [{ provide: QuestionsApi, useValue: { like } }] });
    const states: LikeState[] = [];
    TestBed.inject(Likes)
      .toggle(question)
      .subscribe((state) => states.push(state));
    return states;
  }

  it('answers the click at once, then follows the server', () => {
    const states = statesWhen(() => of({ liked: true, likesCount: 7 }));

    expect(states).toEqual([
      { liked: true, likesCount: 4 },
      { liked: true, likesCount: 7 },
    ]);
  });

  it('goes back to the original state when the request fails, and says so', () => {
    const states = statesWhen(() => throwError(() => new Error('offline')));

    expect(states.at(-1)).toEqual({ liked: false, likesCount: 3 });
    expect(TestBed.inject(Toaster).toast()?.message).toBe('Your like was not saved. Try again.');
  });

  it('ignores a second click until the first one is saved', () => {
    const saved = new Subject<LikeState>();
    const like = vi.fn(() => saved);
    statesWhen(like);
    const likes = TestBed.inject(Likes);

    likes.toggle(question).subscribe();
    expect(like).toHaveBeenCalledOnce();

    saved.complete();
    likes.toggle(question).subscribe();
    expect(like).toHaveBeenCalledTimes(2);
  });
});
