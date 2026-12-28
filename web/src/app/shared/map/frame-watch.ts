/** Below 25 images per second, people see the images rather than the movement. */
const SLOW_FRAME_MS = 40;
const SAMPLES = 8;
/** Longer than this, nobody was looking: the tab was hidden, or the computer asleep. */
const PAUSE_MS = 1_000;

/**
 * Tells when a movement is not smooth. Call the result for each image drawn while moving, with the
 * time in milliseconds, and `null` when the movement ends.
 */
export function watchFrames(onSlow: () => void): (now: number | null) => void {
  let last: number | null = null;
  let gaps: number[] = [];

  return (now) => {
    if (now !== null && last !== null && now - last < PAUSE_MS) {
      gaps.push(now - last);
    }
    last = now;
    if (gaps.length === SAMPLES) {
      // The middle one: a single hiccup says nothing about the device.
      const median = gaps.sort((a, b) => a - b)[SAMPLES / 2];
      gaps = [];
      if (median > SLOW_FRAME_MS) {
        onSlow();
      }
    }
  };
}
