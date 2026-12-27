import { TestBed } from '@angular/core/testing';
import { AnswerRange } from './answer-range';
import { provideHttpClient } from '@angular/common/http';

describe('AnswerRange', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideHttpClient()] }));

  async function render(distanceM: number) {
    const fixture = TestBed.createComponent(AnswerRange);
    fixture.componentRef.setInput('distanceM', distanceM);
    await fixture.whenStable();
    const you = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.you');
    return parseFloat(you!.style.left);
  }

  it.each([
    [0, 0],
    [5_000, 34],
    [10_000, 68],
  ])('places someone %d m away at %d%%', async (distance, expected) => {
    expect(await render(distance)).toBeCloseTo(expected);
  });

  it('keeps someone in another city past the limit, and on the scale', async () => {
    expect(await render(12_000)).toBeGreaterThan(68);
    expect(await render(900_000)).toBeLessThan(100);
  });
});
