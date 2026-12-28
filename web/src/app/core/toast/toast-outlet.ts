import { Component, inject } from '@angular/core';
import { Toast, Toaster } from './toaster';

@Component({
  selector: 'app-toast-outlet',
  template: `
    <div class="place" role="status">
      @if (toaster.toast(); as toast) {
        <div
          class="toast show text-bg-dark"
          (mouseenter)="toaster.hold()"
          (mouseleave)="toaster.release()"
          (focusin)="toaster.hold()"
          (focusout)="toaster.release()"
        >
          <span class="me-auto">{{ toast.message }}</span>
          @if (toast.action; as action) {
            <button type="button" class="btn btn-sm btn-light" (click)="run(action)">
              {{ action.label }}
            </button>
          }
          <button
            type="button"
            class="btn-close btn-close-white"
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
      width: min(24rem, 100vw - 1.5rem);
      translate: -50% 0;
    }

    // In the middle of the map, clear of the panel.
    @media (min-width: 992px) {
      .place {
        left: 67%;
        top: 1.5rem;
      }
    }

    .toast {
      display: flex;
      align-items: center;
      width: 100%;
      min-height: 3.5rem;
      padding: 0.5rem 1rem 0.5rem 1.25rem;
      border: 0;
      border-radius: 1.75rem;
      box-shadow: var(--qrib-shadow-float);
      font-size: 1rem;
      font-weight: 500;
      gap: 0.75rem;
      animation: drop 0.5s var(--qrib-spring);
    }

    .btn-close {
      padding: 0.625rem;
    }

    @keyframes drop {
      from {
        opacity: 0;
        transform: translateY(-1.5rem) scale(0.9);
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
