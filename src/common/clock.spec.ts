import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { SystemClock } from './clock';

describe('TECH-04 System clock', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-21T10:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('Given the system time, When the clock is read, Then the current date is returned', () => {
    const clock = new SystemClock();

    const result = clock.now();

    expect(result).toEqual(new Date('2026-12-21T10:00:00Z'));
  });

  it('Given the system time, When the clock is read, Then a Date object is returned', () => {
    const clock = new SystemClock();

    const result = clock.now();

    expect(result).toBeInstanceOf(Date);
  });
});
