import { computed, signal } from '@angular/core';
import { Observable, Subscription } from 'rxjs';
import { ApiError, toApiError } from './api-error';
import { PageCursor, Question, QuestionPage } from './models';

type FeedStatus = 'loading' | 'ready' | 'failed';
type LoadPage = (cursor: PageCursor | null) => Observable<QuestionPage>;

/** A list of questions that loads page by page. Shared by the nearby and favorites pages. */
export class QuestionFeed {
  private readonly list = signal<readonly Question[]>([]);
  private readonly currentStatus = signal<FeedStatus>('loading');
  private readonly next = signal<PageCursor | null>(null);
  private readonly lastError = signal<ApiError | null>(null);
  private loadPage: LoadPage = () => new Observable();
  private request?: Subscription;

  readonly questions = this.list.asReadonly();
  readonly status = this.currentStatus.asReadonly();
  readonly error = this.lastError.asReadonly();
  readonly hasMore = computed(() => this.next() !== null);
  /** Nothing to show, and nothing more to come. */
  readonly isEmpty = computed(
    () => this.status() === 'ready' && this.list().length === 0 && !this.hasMore(),
  );

  /** Starts over from another source, and forgets what was still on its way. */
  open(loadPage: LoadPage): void {
    this.loadPage = loadPage;
    this.list.set([]);
    this.next.set(null);
    this.fetch();
  }

  loadMore(): void {
    if (this.hasMore() && this.currentStatus() !== 'loading') {
      this.fetch();
    }
  }

  /** Asks again for the page that failed. What was already loaded stays. */
  retry(): void {
    this.fetch();
  }

  update(id: string, changes: Partial<Question>): void {
    this.list.update((questions) =>
      questions.map((question) => (question.id === id ? { ...question, ...changes } : question)),
    );
  }

  /** Takes a question out and returns a function that puts it back where it was. */
  remove(id: string): () => void {
    const before = this.list();
    const index = before.findIndex((question) => question.id === id);
    this.list.set(before.filter((question) => question.id !== id));
    if (this.list().length === 0) {
      this.loadMore();
    }

    return () => this.list.update((questions) => questions.toSpliced(index, 0, before[index]));
  }

  close(): void {
    this.request?.unsubscribe();
  }

  private fetch(): void {
    this.request?.unsubscribe();
    this.currentStatus.set('loading');
    this.lastError.set(null);
    this.request = this.loadPage(this.next()).subscribe({
      next: ({ questions, next }) => {
        this.append(questions);
        this.next.set(next);
        this.currentStatus.set('ready');
      },
      error: (error: unknown) => {
        this.lastError.set(toApiError(error));
        this.currentStatus.set('failed');
      },
    });
  }

  /** A question posted between two requests shifts the pages, so the same one can come twice. */
  private append(questions: readonly Question[]): void {
    this.list.update((current) => {
      const known = new Set(current.map(({ id }) => id));
      return [...current, ...questions.filter(({ id }) => !known.has(id))];
    });
  }
}
