import { TestBed } from '@angular/core/testing';
import { Face } from './face';

describe('Face', () => {
  const draw = (name: string): string => {
    const fixture = TestBed.createComponent(Face);
    fixture.componentRef.setInput('name', name);
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).innerHTML;
  };

  it('is always the same for the same name', () => {
    expect(draw('Sara')).toBe(draw('Sara'));
  });

  it('exists for any name', () => {
    const names = Array.from({ length: 200 }, (_, index) => `سارة ${index}`);

    expect(names.map(draw).every((face) => face.includes('circle'))).toBe(true);
  });
});
