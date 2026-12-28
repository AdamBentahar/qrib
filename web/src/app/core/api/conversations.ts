import { Injectable, inject } from '@angular/core';
import { Answer, Question } from './models';
import { QuestionsApi } from './questions-api';

interface Known {
  question: Question;
  answers?: Answer[];
  askedAt?: number;
}

/** What was asked for a moment ago does not have to be asked for again. */
const FRESH_MS = 10_000;

/**
 * What the app already knows about the questions that people open. A page shows it at once, and
 * asks the server for the rest while people read.
 */
@Injectable({ providedIn: 'root' })
export class Conversations {
  private readonly api = inject(QuestionsApi);
  private readonly known = new Map<string, Known>();

  question(id: string): Question | undefined {
    return this.known.get(id)?.question;
  }

  /** The answers, if all of them are known: they may have come along with the question. */
  answers(id: string): Answer[] | undefined {
    const known = this.known.get(id);
    if (!known) {
      return undefined;
    }
    const { answersCount, latestAnswers } = known.question;
    return (
      known.answers ??
      (answersCount <= latestAnswers.length ? [...latestAnswers].reverse() : undefined)
    );
  }

  keep(question: Question): void {
    this.known.set(question.id, { ...this.known.get(question.id), question });
  }

  keepAnswers(id: string, answers: Answer[]): void {
    const known = this.known.get(id);
    if (known) {
      known.answers = answers;
    }
  }

  /** Someone is about to open this question: a finger or a pointer is on it. */
  prepare(question: Question): void {
    this.keep(question);
    const known = this.known.get(question.id)!;
    if (question.answersCount === 0 || Date.now() - (known.askedAt ?? 0) < FRESH_MS) {
      return;
    }
    known.askedAt = Date.now();
    this.api.answers(question.id).subscribe({
      next: (answers) => this.keepAnswers(question.id, answers),
      // Only a head start. The page itself asks again, and says so when it fails.
      error: () => (known.askedAt = undefined),
    });
  }

  forgetAll(): void {
    this.known.clear();
  }
}
