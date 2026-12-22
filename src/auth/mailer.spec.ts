import { Logger } from '@nestjs/common';
import { afterEach, describe, it, expect, vi } from 'vitest';
import type { User } from '../users/user.types';
import { ConsoleMailer } from './mailer';

const user = { id: 'user-1', email: 'ada@example.com' } as unknown as User;

describe('US-03 Welcome email', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('Given a new user, When the welcome email is sent, Then the user identifier is logged', async () => {
    const logSpy = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    const mailer = new ConsoleMailer();

    await mailer.sendWelcome(user);

    expect(logSpy).toHaveBeenCalledWith('Confirmation email would be sent to user user-1');
  });

  it('Given a new user, When the welcome email is sent, Then the email address is never logged', async () => {
    const logSpy = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    const mailer = new ConsoleMailer();

    await mailer.sendWelcome(user);

    expect(logSpy).not.toHaveBeenCalledWith(expect.stringContaining('ada@example.com'));
  });
});
