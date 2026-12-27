import { MapMarker } from './map-provider';
import { MarkerSet } from './marker-set';

const marker = (id: string, label = id): MapMarker => ({
  id,
  label,
  tag: '350 m',
  kind: 'question',
  latitude: 34,
  longitude: -6,
});

describe('MarkerSet', () => {
  const add = vi.fn((_: MapMarker, element: HTMLElement) => element);
  const remove = vi.fn();
  let markers: MarkerSet<HTMLElement>;

  beforeEach(() => {
    vi.clearAllMocks();
    markers = new MarkerSet(add, remove);
    markers.show([marker('a'), marker('b')]);
  });

  it('only touches the markers that changed', () => {
    markers.show([marker('b'), marker('c')]);

    expect(add.mock.calls.map(([{ id }]) => id)).toEqual(['a', 'b', 'c']);
    expect(remove).toHaveBeenCalledOnce();
  });

  it('activates one marker at a time', () => {
    const [a, b] = add.mock.results.map(({ value }) => value as HTMLElement);

    markers.activate('a');
    markers.activate('b');

    expect(a.classList).not.toContain('is-active');
    expect(b.classList).toContain('is-active');
  });

  it('writes labels as text, never as markup', () => {
    markers.show([marker('x', '<img src=x onerror=alert(1)>')]);

    const element = add.mock.results.at(-1)?.value as HTMLElement;
    expect(element.querySelector('img')).toBeNull();
    expect(element.textContent).toContain('<img');
  });
});
