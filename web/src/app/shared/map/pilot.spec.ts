import type { Map as MapLibre } from 'maplibre-gl';
import { Camera } from './map-view';
import { Pilot } from './pilot';

describe('Pilot', () => {
  const insets = { top: 0, right: 0, bottom: 0, left: 400 };
  const place: Camera = {
    kind: 'place',
    center: { latitude: 33.59, longitude: -7.61 },
    zoom: 15,
  };
  const movedTo = { lng: -7.63, lat: 33.6 };
  const map = {
    getContainer: () => ({ clientWidth: 1200, clientHeight: 800 }),
    getCenter: () => movedTo,
    jumpTo: vi.fn(),
    flyTo: vi.fn(),
    easeTo: vi.fn(),
  };
  let pilot: Pilot;

  beforeEach(() => {
    vi.clearAllMocks();
    pilot = new Pilot(map as unknown as MapLibre, 'full');
    pilot.look(place, insets);
  });

  it('starts where it has to be, then flies', () => {
    expect(map.jumpTo).toHaveBeenCalledOnce();

    pilot.look({ ...place, zoom: 13 }, insets);
    expect(map.flyTo).toHaveBeenCalledOnce();
  });

  it('keeps the place that someone moved the map to when only the interface changes', () => {
    pilot.look(place, { ...insets, left: 300 });

    expect(map.flyTo).not.toHaveBeenCalled();
    expect(map.easeTo).toHaveBeenCalledWith(expect.objectContaining({ center: movedTo }));
  });

  it('does not move for the same view', () => {
    pilot.look({ ...place }, { ...insets });

    expect(map.easeTo).not.toHaveBeenCalled();
    expect(map.flyTo).not.toHaveBeenCalled();
  });

  it('never flies on a device that cannot follow', () => {
    pilot.setDetail('still');
    pilot.look({ ...place, zoom: 13 }, insets);

    expect(map.flyTo).not.toHaveBeenCalled();
    expect(map.jumpTo).toHaveBeenCalledTimes(2);
  });
});
