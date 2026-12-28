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
  private refreshing?: Subscription;
  private shown = '';
  /** Whether the next page is the first one of another list, which replaces what is there. */
  private readonly isReplacing = signal(false);

  readonly questions = this.list.asReadonly();
  readonly status = this.currentStatus.asReadonly();
  readonly error = this.lastError.asReadonly();
  readonly hasMore = computed(() => this.next() !== null);
  /** Nothing to show, and nothing more to come. */
  readonly isEmpty = computed(
    () => this.status() === 'ready' && this.list().length === 0 && !this.hasMore(),
  );

  /** What is there is about to be replaced. */
  readonly isOutdated = computed(() => this.isReplacing() && this.list().length > 0);

  /** Starts over from another source, and forgets what was still on its way. */
  open(loadPage: LoadPage, { keep = false } = {}): void {
    this.loadPage = loadPage;
    if (!keep) {
      this.list.set([]);
    }
    this.next.set(null);
    this.isReplacing.set(true);
    this.fetch();
  }

  /**
   * Opens the list that goes by this name, or brings it up to date without a flicker if it is
   * already there. With `keep`, the previous list stays until the new one arrives.
   */
  show(name: string, loadPage: LoadPage, options: { keep?: boolean } = {}): void {
    if (name !== this.shown) {
      this.shown = name;
      this.open(loadPage, options);
    } else if (this.currentStatus() === 'failed') {
      this.retry();
    } else {
      this.refresh();
    }
  }

  /** Quietly asks for the first page again. If that fails, what is there is still good. */
  private refresh(): void {
    if (this.currentStatus() !== 'ready') {
      return;
    }
    this.refreshing?.unsubscribe();
    this.refreshing = this.loadPage(null).subscribe({
      next: ({ questions, next }) => {
        if (this.list().length > questions.length && next !== null) {
          // More pages were loaded: nothing moves, but everything is up to date.
          const fresh = new Map(questions.map((question) => [question.id, question]));
          this.list.update((current) => current.map((old) => fresh.get(old.id) ?? old));
        } else {
          this.list.set(questions);
          this.next.set(next);
        }
      },
      error: () => undefined,
    });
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
    // What is on its way does not know about this yet.
    this.refreshing?.unsubscribe();
    this.list.update((questions) =>
      questions.map((question) => (question.id === id ? { ...question, ...changes } : question)),
    );
  }

  /** Takes a question out and returns a function that puts it back where it was. */
  remove(id: string): () => void {
    this.refreshing?.unsubscribe();
    const before = this.list();
    const index = before.findIndex((question) => question.id === id);
    this.list.set(before.filter((question) => question.id !== id));
    if (this.list().length === 0) {
      this.loadMore();
    }

    return () => this.list.update((questions) => questions.toSpliced(index, 0, before[index]));
  }

  private fetch(): void {
    this.request?.unsubscribe();
    this.refreshing?.unsubscribe();
    this.currentStatus.set('loading');
    this.lastError.set(null);
    this.request = this.loadPage(this.next()).subscribe({
      next: ({ questions, next }) => {
        if (this.isReplacing()) {
          this.list.set([]);
          this.isReplacing.set(false);
        }
        this.append(questions);
        this.next.set(next);
        this.currentStatus.set('ready');
      },
      error: (error: unknown) => {
        if (this.isReplacing()) {
          // Better nothing than the answer to another question.
          this.list.set([]);
        }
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
