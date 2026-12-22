import { describe, it, expect } from 'vitest';
import { isPgError } from './pg-error';

describe('TECH-07 Postgres error detection', () => {
  it('Given an error with code 23505, When it is checked for 23505, Then it matches', () => {
    const error = { code: '23505' };

    const result = isPgError(error, '23505');

    expect(result).toBe(true);
  });

  it('Given an error with code 23503, When it is checked for 23505, Then it does not match', () => {
    const error = { code: '23503' };

    const result = isPgError(error, '23505');

    expect(result).toBe(false);
  });

  it('Given a value that is not an object, When it is checked, Then it does not match', () => {
    const error = 'boom';

    const result = isPgError(error, '23505');

    expect(result).toBe(false);
  });
});