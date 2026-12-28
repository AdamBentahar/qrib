import { Box, chooseOpen } from './crowd';

describe('chooseOpen', () => {
  const free: Box = { left: -500, right: 500, top: 0, bottom: 800 };

  it('opens bubbles that stand apart', () => {
    expect(
      chooseOpen(
        [
          { middle: 0, bottom: 100, width: 200 },
          { middle: 300, bottom: 100, width: 200 },
          { middle: 0, bottom: 300, width: 200 },
        ],
        free,
      ),
    ).toEqual([true, true, true]);
  });

  it('folds the one that comes later when two would cover each other', () => {
    expect(
      chooseOpen(
        [
          { middle: 0, bottom: 100, width: 200 },
          { middle: 80, bottom: 100, width: 200 },
        ],
        free,
      ),
    ).toEqual([true, false]);
  });

  it('lets a bubble open next to one that is folded', () => {
    expect(
      chooseOpen(
        [
          { middle: 0, bottom: 100, width: 200 },
          { middle: 90, bottom: 100, width: 200 },
          { middle: 230, bottom: 100, width: 200 },
        ],
        free,
      ),
    ).toEqual([true, false, true]);
  });

  it('folds a bubble that would be cut by the interface or the edge of the screen', () => {
    const panel: Box = { ...free, left: 0 };
    expect(
      chooseOpen(
        [
          { middle: 50, bottom: 100, width: 200 },
          { middle: 150, bottom: 200, width: 200 },
          { middle: 450, bottom: 300, width: 200 },
          { middle: 150, bottom: 20, width: 200 },
        ],
        panel,
      ),
    ).toEqual([false, true, false, false]);
  });
});
