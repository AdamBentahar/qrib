import { TestBed } from '@angular/core/testing';
import { DeviceDetail } from './detail';

describe('DeviceDetail', () => {
  const open = () => {
    TestBed.resetTestingModule();
    return TestBed.inject(DeviceDetail);
  };

  beforeEach(() => localStorage.clear());

  it('starts with everything, and goes down one step at a time', () => {
    const detail = open();
    expect(detail.level()).toBe('full');

    detail.lower();
    expect(detail.level()).toBe('light');
    detail.lower();
    detail.lower();
    expect(detail.level()).toBe('still');
  });

  it('never goes back up during a visit', () => {
    const detail = open();
    detail.lower('still');
    detail.lower('light');
    expect(detail.level()).toBe('still');
  });

  it('remembers a slow device, but not forever', () => {
    open().lower();
    expect(open().level()).toBe('light');

    const lastWeek = Date.now() - 8 * 24 * 3_600_000;
    localStorage.setItem('qrib.detail', JSON.stringify({ level: 'light', at: lastWeek }));
    expect(open().level()).toBe('full');
  });
});
