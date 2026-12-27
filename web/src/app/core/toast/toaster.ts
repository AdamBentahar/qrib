import { Injectable, signal } from '@angular/core';

const DURATION_MS = 8_000;

export interface Toast {
  message: string;
  action?: { label: string; run: () => void };
}

/** Short confirmations at the bottom of the screen. A new one replaces the previous one. */
@Injectable({ providedIn: 'root' })
export class Toaster {
  private readonly current = signal<Toast | null>(null);
  private timer?: ReturnType<typeof setTimeout>;

  readonly toast = this.current.asReadonly();

  show(message: string, action?: Toast['action']): void {
    this.current.set({ message, action });
    this.release();
  }

  /** Keeps the toast on screen while someone is about to use it. */
  hold(): void {
    clearTimeout(this.timer);
  }

  release(): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.dismiss(), DURATION_MS);
  }

  dismiss(): void {
    clearTimeout(this.timer);
    this.current.set(null);
  }
}
