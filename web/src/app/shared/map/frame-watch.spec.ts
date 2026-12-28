import { watchFrames } from './frame-watch';

describe('watchFrames', () => {
  let slow = 0;
  const play = (gaps: number[]) => {
    const watch = watchFrames(() => slow++);
    let now = 0;
    watch(now);
    gaps.forEach((gap) => watch((now += gap)));
  };

  beforeEach(() => (slow = 0));

  it('is quiet when the map moves smoothly, even after a hiccup', () => {
    play([16, 17, 300, 16, 16, 17, 16, 16]);
    expect(slow).toBe(0);
  });

  it('tells when most images come late', () => {
    play([90, 80, 16, 95, 90, 70, 85, 90]);
    expect(slow).toBe(1);
  });

  it('does not count the time when nobody was looking', () => {
    play(Array<number>(20).fill(5_000));
    expect(slow).toBe(0);
  });
});
