import { Component, input, output, signal } from '@angular/core';

/** Less than this is a tap by an unsteady finger. */
const TAP_PX = 6;
/** How much of the way a finger has to go for the sheet to do the rest. */
const ENOUGH = 0.2;

/** The handle of the sheet of a phone. A tap or a pull opens the map, another one closes it. */
@Component({
  selector: 'app-sheet-grip',
  template: `
    <button
      type="button"
      (click)="press()"
      (pointerdown)="grab($event)"
      (pointermove)="drag($event)"
      (pointerup)="release()"
      (pointercancel)="letGo()"
    >
      <span class="visually-hidden">{{ isOpen() ? 'Show list' : 'Show map' }}</span>
    </button>
  `,
  styleUrl: './sheet-grip.scss',
})
export class SheetGrip {
  readonly isOpen = input.required<boolean>();
  /** How far down the sheet is when it is open, in pixels. */
  readonly travel = input.required<number>();

  readonly toggled = output<boolean>();
  /** How far down a finger holds the sheet, in pixels. Null once it lets go. */
  readonly pulled = output<number | null>();

  private readonly pull = signal<number | null>(null);
  private grabbedAt = 0;
  private wasDragged = false;

  protected press(): void {
    // The click that ends a pull has already been dealt with.
    if (!this.wasDragged) {
      this.toggled.emit(!this.isOpen());
    }
    this.wasDragged = false;
  }

  protected grab({ clientY, pointerId, target }: PointerEvent): void {
    this.wasDragged = false;
    if (scrollY === 0) {
      this.grabbedAt = clientY - this.restingPull();
      this.hold(this.restingPull());
      (target as Element).setPointerCapture(pointerId);
    }
  }

  protected drag({ clientY }: PointerEvent): void {
    if (this.pull() !== null) {
      const pull = Math.min(Math.max(clientY - this.grabbedAt, 0), this.travel());
      this.wasDragged ||= Math.abs(pull - this.restingPull()) > TAP_PX;
      this.hold(pull);
    }
  }

  /** Goes on to where the finger was heading. */
  protected release(): void {
    const pull = this.pull();
    this.letGo();
    if (pull !== null && this.wasDragged) {
      const share = pull / this.travel();
      this.toggled.emit(share > (this.isOpen() ? 1 - ENOUGH : ENOUGH));
    }
  }

  protected letGo(): void {
    this.hold(null);
  }

  private restingPull(): number {
    return this.isOpen() ? this.travel() : 0;
  }

  private hold(pull: number | null): void {
    this.pull.set(pull);
    this.pulled.emit(pull);
  }
}
