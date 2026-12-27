import { bearingBetween, compassPoint, pointAt } from './geo-point';

const rabat = { latitude: 34.0241, longitude: -6.8229 };
const casablanca = { latitude: 33.5992, longitude: -7.6124 };

describe('bearingBetween', () => {
  it('is 0 due north and 90 due east', () => {
    const origin = { latitude: 0, longitude: 0 };

    expect(bearingBetween(origin, { latitude: 1, longitude: 0 })).toBeCloseTo(0);
    expect(bearingBetween(origin, { latitude: 0, longitude: 1 })).toBeCloseTo(90);
  });

  it('points south-west from Rabat to Casablanca, and back north-east', () => {
    expect(compassPoint(bearingBetween(rabat, casablanca))).toBe('south-west');
    expect(compassPoint(bearingBetween(casablanca, rabat))).toBe('north-east');
  });
});

describe('compassPoint', () => {
  it('wraps around north', () => {
    expect(compassPoint(350)).toBe('north');
    expect(compassPoint(10)).toBe('north');
  });
});

describe('pointAt', () => {
  it('goes the distance in the direction', () => {
    const north = pointAt(rabat, 0, 11_132);
    const east = pointAt(rabat, 90, 11_132);

    expect(north.latitude - rabat.latitude).toBeCloseTo(0.1);
    expect(compassPoint(bearingBetween(rabat, north))).toBe('north');
    expect(compassPoint(bearingBetween(rabat, east))).toBe('east');
  });
});
