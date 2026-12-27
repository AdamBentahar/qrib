import { DistancePipe } from './distance-pipe';

describe('DistancePipe', () => {
  const pipe = new DistancePipe();

  it.each([
    [0, '0 m'],
    [347, '350 m'],
    [994, '990 m'],
    [996, '1 km'],
    [1_465, '1.5 km'],
    [9_960, '10 km'],
    [87_213, '87 km'],
  ])('writes %d metres as "%s"', (metres, expected) => {
    expect(pipe.transform(metres)).toBe(expected);
  });
});
