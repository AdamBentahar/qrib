import { Injectable, signal } from '@angular/core';

/**
 * Which question the user opened last. Its plate has the same transition name in the list and on
 * its page, so the browser moves it from one to the other instead of cutting.
 */
@Injectable({ providedIn: 'root' })
export class SharedPlate {
  private readonly questionId = signal<string | null>(null);

  follow(questionId: string): void {
    this.questionId.set(questionId);
  }

  nameFor(questionId: string): string | null {
    return this.questionId() === questionId ? 'question-plate' : null;
  }
}
