import { TimeAgoPipe } from './time-ago-pipe';

describe('TimeAgoPipe', () => {
  const pipe = new TimeAgoPipe();
  const now = Date.parse('2027-01-10T12:00:00Z');

  it.each([
    ['2027-01-10T11:59:30Z', 'just now'],
    ['2027-01-10T12:00:05Z', 'just now'],
    ['2027-01-10T11:25:00Z', '35 minutes ago'],
    ['2027-01-09T10:00:00Z', 'yesterday'],
    ['2026-12-20T12:00:00Z', '3 weeks ago'],
  ])('describes %s as "%s"', (date, expected) => {
    expect(pipe.transform(date, now)).toBe(expected);
  });
});
