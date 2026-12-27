import { signal } from '@angular/core';
import { Observable, Subscription } from 'rxjs';
import { ApiError, toApiError } from './api-error';
import { Question, QuestionPage } from './models';

type FeedStatus = 'loading' | 'ready' | 'failed';

/** A list of questions that loads page by page. Shared by the nearby and favorites pages. */
export class QuestionFeed {
  private readonly list = signal<readonly Question[]>([]);
  private readonly currentStatus = signal<FeedStatus>('loading');
  private readonly nextPage = signal<number | null>(null);
  private readonly lastError = signal<ApiError | null>(null);
  private loadPage: (page: number) => Observable<QuestionPage> = () => new Observable();
  private request?: Subscription;

  readonly questions = this.list.asReadonly();
  readonly status = this.currentStatus.asReadonly();
  readonly error = this.lastError.asReadonly();
  readonly following = this.nextPage.asReadonly();

  /** Starts over from another source, and forgets what was still on its way. */
  open(loadPage: (page: number) => Observable<QuestionPage>): void {
    this.loadPage = loadPage;
    this.reload();
  }

  reload(): void {
    this.list.set([]);
    this.nextPage.set(null);
    this.fetch(1);
  }

  loadMore(): void {
    const page = this.nextPage();
    if (page !== null && this.currentStatus() !== 'loading') {
      this.fetch(page);
    }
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

    return () => this.list.update((questions) => questions.toSpliced(index, 0, before[index]));
  }

  close(): void {
    this.request?.unsubscribe();
  }

  private fetch(page: number): void {
    this.request?.unsubscribe();
    this.currentStatus.set('loading');
    this.lastError.set(null);
    this.request = this.loadPage(page).subscribe({
      next: ({ questions, meta }) => {
        this.append(questions);
        this.nextPage.set(meta.nextPage);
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
