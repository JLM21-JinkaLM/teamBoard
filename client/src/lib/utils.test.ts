import { dueState, initials, labelStyle, positionBetween, toDateInput } from './utils';

describe('initials', () => {
  it('uses first and last name', () => {
    expect(initials('Lakshmi Maneesha Jinka')).toBe('LJ');
  });
  it('handles single names and blanks', () => {
    expect(initials('Ravi')).toBe('RA');
    expect(initials('   ')).toBe('?');
  });
});

describe('positionBetween', () => {
  it('places between two neighbours', () => {
    expect(positionBetween(1000, 2000)).toBe(1500);
  });
  it('appends and prepends', () => {
    expect(positionBetween(3000, undefined)).toBe(4000);
    expect(positionBetween(undefined, 1000)).toBe(0);
    expect(positionBetween()).toBe(1000);
  });
});

describe('dueState', () => {
  const now = new Date(2026, 5, 15, 10);
  it('classifies due dates relative to today', () => {
    expect(dueState(null, now)).toBeNull();
    expect(dueState(new Date(2026, 5, 14).toISOString(), now)).toBe('overdue');
    expect(dueState(new Date(2026, 5, 15, 23).toISOString(), now)).toBe('today');
    expect(dueState(new Date(2026, 5, 17).toISOString(), now)).toBe('soon');
    expect(dueState(new Date(2026, 6, 1).toISOString(), now)).toBe('later');
  });
});

describe('misc helpers', () => {
  it('gives the same label the same colour regardless of case', () => {
    expect(labelStyle('Frontend')).toBe(labelStyle('frontend'));
  });
  it('formats dates for date inputs', () => {
    expect(toDateInput(new Date(2026, 0, 5, 12).toISOString())).toBe('2026-01-05');
    expect(toDateInput(null)).toBe('');
  });
});
