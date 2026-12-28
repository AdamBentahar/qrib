import { Component, inject } from '@angular/core';
import { Toast, Toaster } from './toaster';

@Component({
  selector: 'app-toast-outlet',
  template: `
    <div class="place" role="status">
      @if (toaster.toast(); as toast) {
        <div
          class="toast show glass"
          (mouseenter)="toaster.hold()"
          (mouseleave)="toaster.release()"
          (focusin)="toaster.hold()"
          (focusout)="toaster.release()"
        >
          <span class="me-auto">{{ toast.message }}</span>
          @if (toast.action; as action) {
            <button type="button" class="btn btn-sm btn-quiet" (click)="run(action)">
              {{ action.label }}
            </button>
          }
          <button
            type="button"
            class="btn-close"
            aria-label="Dismiss"
            (click)="toaster.dismiss()"
          ></button>
        </div>
      }
    </div>
  `,
  styles: `
    .place {
      position: fixed;
      z-index: 1090;
      top: calc(env(safe-area-inset-top) + 0.75rem);
      left: 50%;
      display: flex;
      justify-content: center;
      width: calc(100vw - 1.5rem);
      pointer-events: none;
      translate: -50% 0;
    }

    .toast {
      --bs-toast-color: var(--qrib-label);

      display: flex;
      align-items: center;
      width: auto;
      max-width: 26rem;
      min-height: 3.25rem;
      padding: 0.25rem 0.5rem 0.25rem 1.25rem;
      border-radius: 1.625rem;
      font-size: 0.9375rem;
      font-weight: 500;
      gap: 0.5rem;
      pointer-events: auto;
      animation: drop 0.55s var(--qrib-glide);
    }

    .btn-close {
      padding: 0.8125rem;
      background-size: 0.75rem;

      @media (prefers-color-scheme: dark) {
        filter: invert(1);
      }
    }

    @keyframes drop {
      from {
        opacity: 0;
        transform: translateY(-1rem) scale(0.94);
      }
    }
  `,
})
export class ToastOutlet {
  protected readonly toaster = inject(Toaster);

  protected run(action: NonNullable<Toast['action']>): void {
    this.toaster.dismiss();
    action.run();
  }
}
