import { Subject, of, throwError } from 'rxjs';
import { Question, QuestionPage } from './models';
import { QuestionFeed } from './question-feed';

const question = (id: string) => ({ id, liked: false }) as Question;
const page = (ids: string[], nextPage: number | null = null): QuestionPage => ({
  questions: ids.map(question),
  meta: { page: 1, nextPage },
});

describe('QuestionFeed', () => {
  let feed: QuestionFeed;
  const ids = () => feed.questions().map(({ id }) => id);

  beforeEach(() => (feed = new QuestionFeed()));

  it('adds pages one after the other, without repeating a question', () => {
    const pages = [page(['a', 'b'], 2), page(['b', 'c'])];
    feed.open((number) => of(pages[number - 1]));
    expect(ids()).toEqual(['a', 'b']);

    feed.loadMore();

    expect(ids()).toEqual(['a', 'b', 'c']);
    expect(feed.following()).toBeNull();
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
