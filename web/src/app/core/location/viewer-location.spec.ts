import { TestBed } from '@angular/core/testing';
import { ViewerLocation, ViewerPlace } from './viewer-location';

const rabat: ViewerPlace = { latitude: 34.0241, longitude: -6.8229, label: 'Rabat' };

describe('ViewerLocation', () => {
  /** As if the page had been loaded again. */
  const revisit = () => {
    TestBed.resetTestingModule();
    return TestBed.inject(ViewerLocation);
  };

  beforeEach(() => localStorage.clear());

  it('remembers a chosen place', () => {
    revisit().choose(rabat);

    expect(revisit().place()).toEqual(rabat);
  });

  it('does not trust a measure that is more than an hour old', () => {
    revisit().choose({ ...rabat, measuredAt: Date.now() - 59 * 60_000 });
    expect(revisit().place()).not.toBeNull();

    revisit().choose({ ...rabat, measuredAt: Date.now() - 61 * 60_000 });
    expect(revisit().place()).toBeNull();
  });

  it('leaves nothing behind once forgotten', () => {
    revisit().choose(rabat);
    revisit().forget();

    expect(revisit().place()).toBeNull();
  });

  it('survives a storage that does not make sense', () => {
    localStorage.setItem('qrib.location', '{');

    expect(revisit().place()).toBeNull();
  });
});
