export interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const FOLDED_PX = 36;
const OPEN_PX = 44;
const MARGINS_PX = 24;
const GAP_PX = 6;

/**
 * Unfolds as many bubbles as there is room for, the first ones first. Half a question behind the
 * interface helps nobody: those that do not fit in the free part of the map stay folded.
 */
export function unfold(elements: readonly HTMLElement[], free: Box): void {
  // All of the measures first, then all of the changes: mixing them would lay out the page each time.
  const boxes = elements.map((element) => {
    const text = element.querySelector('.text');
    const { left, right, bottom } = element.getBoundingClientRect();
    return {
      middle: (left + right) / 2,
      bottom,
      width: OPEN_PX + (text?.scrollWidth ?? 0) + MARGINS_PX,
    };
  });
  const isOpen = chooseOpen(boxes, free);

  elements.forEach((element, index) => element.classList.toggle('folded', !isOpen[index]));
}

/** For each bubble, whether it can show its text without covering one that comes before it. */
export function chooseOpen(
  bubbles: readonly { middle: number; bottom: number; width: number }[],
  free: Box,
): boolean[] {
  const taken: Box[] = [];

  return bubbles.map(({ middle, bottom, width }) => {
    const boxOf = (size: number, height: number): Box => ({
      left: middle - size / 2 - GAP_PX,
      right: middle + size / 2 + GAP_PX,
      top: bottom - height - GAP_PX,
      bottom: bottom + GAP_PX,
    });
    const open = boxOf(width, OPEN_PX);
    const isWhole =
      open.left >= free.left &&
      open.right <= free.right &&
      open.top >= free.top &&
      open.bottom <= free.bottom;
    const hasRoom = isWhole && !taken.some((box) => overlap(box, open));
    taken.push(hasRoom ? open : boxOf(FOLDED_PX, FOLDED_PX));
    return hasRoom;
  });
}

function overlap(a: Box, b: Box): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}
