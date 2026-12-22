import type { Response } from 'express';
import { describe, it, expect, vi } from 'vitest';
import type { User } from '../users/user.types';
import type { AuthService } from './auth.service';
import { toUserResponse } from './dto/user-response.dto';
import type { RegisterDto } from './dto/register.dto';
import type { SessionCookie } from './session-cookie';
import type { SessionTokens } from './session-tokens';
import { UsersController } from './users.controller';

const response = {} as Response;
const dto = { email: 'ada@example.com' } as unknown as RegisterDto;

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
  const auth = {
    register: vi.fn().mockResolvedValue(user),
    getActiveUser: vi.fn().mockResolvedValue(user),
  };
  const tokens = { sign: vi.fn().mockResolvedValue('signed-token') };
  const cookie = { set: vi.fn(), clear: vi.fn() };
  const controller = new UsersController(
    auth as unknown as AuthService,
    tokens as unknown as SessionTokens,
    cookie as unknown as SessionCookie,
  );
  return { controller, auth, tokens, cookie, user };
}

describe('US-03 Sign up and read my account (controller)', () => {
  it('Given a registration form, When the visitor signs up, Then the auth service receives the form', async () => {
    const { controller, auth } = buildController();

    await controller.register(dto, response);

    expect(auth.register).toHaveBeenCalledWith(dto);
  });

  it('Given a valid registration, When the visitor signs up, Then the new user is logged in with a session cookie', async () => {
    const { controller, cookie } = buildController();

    await controller.register(dto, response);

    expect(cookie.set).toHaveBeenCalledWith(response, 'signed-token');
  });

  it('Given a valid registration, When the visitor signs up, Then the user is returned without secrets', async () => {
    const { controller, user } = buildController();

    const result = await controller.register(dto, response);

    expect(result).toEqual(toUserResponse(user));
  });

  it('Given an email already used, When the visitor signs up, Then no cookie is set', async () => {
    const { controller, auth, cookie } = buildController();
    auth.register.mockRejectedValue(new Error('Email already used'));

    await controller.register(dto, response).catch(() => undefined);

    expect(cookie.set).not.toHaveBeenCalled();
  });

  it('Given a logged-in session, When the user reads their account, Then the auth service receives the session user', async () => {
    const { controller, auth } = buildController();

    await controller.me({ sub: 'user-1', roles: ['delegator'] });

    expect(auth.getActiveUser).toHaveBeenCalledWith('user-1');
  });

  it('Given a logged-in session, When the user reads their account, Then the user is returned without secrets', async () => {
    const { controller, user } = buildController();

    const result = await controller.me({ sub: 'user-1', roles: ['delegator'] });

    expect(result).toEqual(toUserResponse(user));
  });
});
