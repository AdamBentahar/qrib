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

  it('comes back as it was, then up to date without a flicker', () => {
    const later = new Subject<QuestionPage>();
    let isFirst = true;
    const load = () => {
      const answer = isFirst ? of(page(['a', 'b'])) : later;
      isFirst = false;
      return answer;
    };
    feed.show('here', load);

    feed.show('here', load);
    expect(ids()).toEqual(['a', 'b']);
    expect(feed.status()).toBe('ready');

    later.next(page(['new', 'a', 'b']));
    expect(ids()).toEqual(['new', 'a', 'b']);
  });

  it('does not let an old answer undo what someone has just done', () => {
    const later = new Subject<QuestionPage>();
    let isFirst = true;
    const load = () => (isFirst ? of(page(['a'])) : later);
    feed.show('here', load);
    isFirst = false;
    feed.show('here', load);

    feed.update('a', { liked: true });
    later.next(page(['a']));

    expect(feed.questions()[0].liked).toBe(true);
  });

  it('keeps the previous list until the next one arrives, when asked to', () => {
    const later = new Subject<QuestionPage>();
    feed.show('5 km', () => of(page(['a'])));

    feed.show('25 km', () => later, { keep: true });
    expect(ids()).toEqual(['a']);
    expect(feed.isOutdated()).toBe(true);

    later.next(page(['b', 'c']));
    expect(ids()).toEqual(['b', 'c']);
    expect(feed.isOutdated()).toBe(false);
  });

  it('updates one question', () => {
    feed.open(() => of(page(['a', 'b'])));

    feed.update('b', { liked: true });

    expect(feed.questions().map(({ liked }) => liked)).toEqual([false, true]);
  });
});
