import { Injectable, signal } from '@angular/core';

const DURATION_MS = 6_000;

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
    clearTimeout(this.timer);
    this.current.set({ message, action });
    this.timer = setTimeout(() => this.dismiss(), DURATION_MS);
  }

  dismiss(): void {
    clearTimeout(this.timer);
    this.current.set(null);
  }
}
