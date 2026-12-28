import { chooseOpen } from './crowd';

describe('chooseOpen', () => {
  it('opens bubbles that stand apart', () => {
    expect(
      chooseOpen([
        { middle: 0, bottom: 100, width: 200 },
        { middle: 300, bottom: 100, width: 200 },
        { middle: 0, bottom: 300, width: 200 },
      ]),
    ).toEqual([true, true, true]);
  });

  it('folds the one that comes later when two would cover each other', () => {
    expect(
      chooseOpen([
        { middle: 0, bottom: 100, width: 200 },
        { middle: 80, bottom: 100, width: 200 },
      ]),
    ).toEqual([true, false]);
  });

  it('lets a bubble open next to one that is folded', () => {
    expect(
      chooseOpen([
        { middle: 0, bottom: 100, width: 200 },
        { middle: 90, bottom: 100, width: 200 },
        { middle: 230, bottom: 100, width: 200 },
      ]),
    ).toEqual([true, false, true]);
  });
});
