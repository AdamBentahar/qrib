import { OnFootPipe } from './on-foot-pipe';

describe('OnFootPipe', () => {
  it.each([
    [0, null],
    [30, '1 min walk'],
    [530, '9 min walk'],
    [3_000, '49 min walk'],
    [3_001, null],
    [null, null],
  ])('describes %s metres as "%s"', (metres, expected) => {
    expect(new OnFootPipe().transform(metres)).toBe(expected);
  });
});
