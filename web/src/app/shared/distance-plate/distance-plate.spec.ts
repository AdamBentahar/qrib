import { TestBed } from '@angular/core/testing';
import { ViewerLocation } from '../../core/location/viewer-location';
import { DistancePlate } from './distance-plate';

const rabat = { latitude: 34.0241, longitude: -6.8229 };
const casablanca = { latitude: 33.5992, longitude: -7.6124 };

describe('DistancePlate', () => {
  async function render(distanceM: number | null) {
    const fixture = TestBed.createComponent(DistancePlate);
    fixture.componentRef.setInput('distanceM', distanceM);
    fixture.componentRef.setInput('location', casablanca);
    await fixture.whenStable();
    return (fixture.nativeElement as HTMLElement).textContent?.replace(/\s+/g, ' ').trim();
  }

  beforeEach(() => {
    localStorage.clear();
    TestBed.inject(ViewerLocation).choose({ ...rabat, label: 'Rabat' });
  });

  it('tells how far and which way', async () => {
    expect(await render(87_213)).toBe('87 km to the south-west');
  });

  it('does not point anywhere from the place itself', async () => {
    expect(await render(12)).toBe('Here');
  });

  it('says when the distance is unknown', async () => {
    expect(await render(null)).toBe('Distance unknown');
  });
});
