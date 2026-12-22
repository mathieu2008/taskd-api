import type { Response } from 'express';
import { describe, it, expect, vi } from 'vitest';
import type { User } from '../users/user.types';
import type { AuthService } from './auth.service';
import type { LoginDto } from './dto/login.dto';
import { toUserResponse } from './dto/user-response.dto';
import type { SessionCookie } from './session-cookie';
import type { SessionTokens } from './session-tokens';
import { SessionsController } from './sessions.controller';

const response = {} as Response;
const dto = { identifier: 'ada@example.com', password: 'Passw0rd1' } as unknown as LoginDto;

function buildUser(): User {
  return {
    id: 'user-1',
    lastName: 'Lovelace',
    firstName: 'Ada',
    username: null,
    profession: 'Engineer',
    phoneNumber: '+22901020304',
    email: 'ada@example.com',
    roles: ['delegator'],
    isSuspended: false,
  } as unknown as User;
}

function buildController(user: User = buildUser()) {
  const auth = { login: vi.fn().mockResolvedValue(user) };
  const tokens = { sign: vi.fn().mockResolvedValue('signed-token') };
  const cookie = { set: vi.fn(), clear: vi.fn() };
  const controller = new SessionsController(
    auth as unknown as AuthService,
    tokens as unknown as SessionTokens,
    cookie as unknown as SessionCookie,
  );
  return { controller, auth, tokens, cookie, user };
}

describe('US-05 Log in and log out (controller)', () => {
  it('Given an identifier and a password, When the user logs in, Then the auth service receives them', async () => {
    const { controller, auth } = buildController();

    await controller.login(dto, response);

    expect(auth.login).toHaveBeenCalledWith('ada@example.com', 'Passw0rd1');
  });

  it('Given valid credentials, When the user logs in, Then a token is signed for this user', async () => {
    const { controller, tokens, user } = buildController();

    await controller.login(dto, response);

    expect(tokens.sign).toHaveBeenCalledWith(user);
  });

  it('Given valid credentials, When the user logs in, Then the signed token is stored in the session cookie', async () => {
    const { controller, cookie } = buildController();

    await controller.login(dto, response);

    expect(cookie.set).toHaveBeenCalledWith(response, 'signed-token');
  });

  it('Given valid credentials, When the user logs in, Then the user is returned without secrets', async () => {
    const { controller, user } = buildController();

    const result = await controller.login(dto, response);

    expect(result).toEqual(toUserResponse(user));
  });

  it('Given wrong credentials, When the user logs in, Then no cookie is set', async () => {
    const { controller, auth, cookie } = buildController();
    auth.login.mockRejectedValue(new Error('Invalid credentials'));

    await controller.login(dto, response).catch(() => undefined);

    expect(cookie.set).not.toHaveBeenCalled();
  });

  it('Given a logged-in user, When they log out, Then the session cookie is cleared', () => {
    const { controller, cookie } = buildController();

    controller.logout(response);

    expect(cookie.clear).toHaveBeenCalledWith(response);
  });
});
