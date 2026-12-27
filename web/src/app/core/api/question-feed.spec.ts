import { Subject, of, throwError } from 'rxjs';
import { PageCursor, Question, QuestionPage } from './models';
import { QuestionFeed } from './question-feed';

const question = (id: string) => ({ id, liked: false }) as Question;
const page = (ids: string[], next: PageCursor | null = null): QuestionPage => ({
  questions: ids.map(question),
  next,
});

describe('QuestionFeed', () => {
  let feed: QuestionFeed;
  const ids = () => feed.questions().map(({ id }) => id);

  beforeEach(() => (feed = new QuestionFeed()));

  it('adds pages one after the other, without repeating a question', () => {
    feed.open((cursor) => of(cursor === null ? page(['a', 'b'], 2) : page(['b', 'c'])));
    expect(ids()).toEqual(['a', 'b']);
    expect(feed.hasMore()).toBe(true);

    feed.loadMore();

    expect(ids()).toEqual(['a', 'b', 'c']);
    expect(feed.hasMore()).toBe(false);
  });

  it('keeps what is loaded when a following page fails, and asks for that page again', () => {
    const cursors: (PageCursor | null)[] = [];
    let isOnline = false;
    feed.open((cursor) => {
      cursors.push(cursor);
      if (cursor === null) return of(page(['a'], 2));
      return isOnline ? of(page(['b'])) : throwError(() => new Error('offline'));
    });

    feed.loadMore();
    expect(feed.status()).toBe('failed');
    expect(ids()).toEqual(['a']);

    isOnline = true;
    feed.retry();
    expect(ids()).toEqual(['a', 'b']);
    expect(cursors).toEqual([null, 2, 2]);
  });

  it('is only empty when there is nothing left to load', () => {
    feed.open((cursor) => of(cursor === null ? page(['a'], 'cursor') : page(['b'])));

    feed.remove('a');
    expect(ids()).toEqual(['b']);
    expect(feed.isEmpty()).toBe(false);

    feed.remove('b');
    expect(feed.isEmpty()).toBe(true);
  });

  it('ignores the answer to a request that is no longer relevant', () => {
    const slow = new Subject<QuestionPage>();
    feed.open(() => slow);
    feed.open(() => of(page(['new'])));

    slow.next(page(['old']));

    expect(ids()).toEqual(['new']);
  });

  it('reports a failure, then recovers', () => {
    feed.open(() => throwError(() => new Error('offline')));
    expect(feed.status()).toBe('failed');
    expect(feed.error()?.code).toBe('unreachable');

    feed.open(() => of(page(['a'])));
    expect(feed.status()).toBe('ready');
    expect(feed.error()).toBeNull();
  });

  it('puts a removed question back where it was', () => {
    feed.open(() => of(page(['a', 'b', 'c'])));

    const putBack = feed.remove('b');
    expect(ids()).toEqual(['a', 'c']);

    putBack();
    expect(ids()).toEqual(['a', 'b', 'c']);
  });

  it('updates one question', () => {
    feed.open(() => of(page(['a', 'b'])));

    feed.update('b', { liked: true });

    expect(feed.questions().map(({ liked }) => liked)).toEqual([false, true]);
  });
});
