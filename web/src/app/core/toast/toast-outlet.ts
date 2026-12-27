import { Component, inject } from '@angular/core';
import { Toast, Toaster } from './toaster';

@Component({
  selector: 'app-toast-outlet',
  template: `
    <div class="toast-container position-fixed start-50 translate-middle-x p-3" role="status">
      @if (toaster.toast(); as toast) {
        <div
          class="toast show text-bg-dark border-0 w-100"
          (mouseenter)="toaster.hold()"
          (mouseleave)="toaster.release()"
          (focusin)="toaster.hold()"
          (focusout)="toaster.release()"
        >
          <div class="d-flex align-items-center gap-3 py-2 px-3">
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
        </div>
      }
    </div>
  `,
  styles: `
    .toast-container {
      bottom: var(--qrib-tab-bar-height);
      width: min(26rem, 100%);
    }

    @media (min-width: 768px) {
      .toast-container {
        bottom: 0;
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
