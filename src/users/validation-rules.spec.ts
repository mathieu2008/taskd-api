import { describe, it, expect } from 'vitest';
import { PASSWORD_REGEX, PHONE_REGEX } from './validation-rules';

describe('US-03 Validation rules', () => {
  it('Given an international phone number, When it is checked, Then it is accepted', () => {
    const phone = '+22901020304';

    const result = PHONE_REGEX.test(phone);

    expect(result).toBe(true);
  });

  it('Given a phone number without the plus sign, When it is checked, Then it is refused', () => {
    const phone = '22901020304';

    const result = PHONE_REGEX.test(phone);

    expect(result).toBe(false);
  });

  it('Given a phone number that is too short, When it is checked, Then it is refused', () => {
    const phone = '+22901';

    const result = PHONE_REGEX.test(phone);

    expect(result).toBe(false);
  });

  it('Given a password with letters and digits, When it is checked, Then it is accepted', () => {
    const password = 'Passw0rd1';

    const result = PASSWORD_REGEX.test(password);

    expect(result).toBe(true);
  });

  it('Given a password without digit, When it is checked, Then it is refused', () => {
    const password = 'Password';

    const result = PASSWORD_REGEX.test(password);

    expect(result).toBe(false);
  });

  it('Given a password without letter, When it is checked, Then it is refused', () => {
    const password = '12345678';

    const result = PASSWORD_REGEX.test(password);

    expect(result).toBe(false);
  });

  it('Given a password of seven characters, When it is checked, Then it is refused', () => {
    const password = 'Pass0rd';

    const result = PASSWORD_REGEX.test(password);

    expect(result).toBe(false);
  });

  it('Given a password longer than 72 characters, When it is checked, Then it is refused', () => {
    const password = `A1${'a'.repeat(71)}`;

    const result = PASSWORD_REGEX.test(password);

    expect(result).toBe(false);
  });
});
