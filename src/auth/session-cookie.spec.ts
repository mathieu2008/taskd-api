import type { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import { describe, it, expect, vi } from 'vitest';
import type { Env } from '../config/env';
import { SESSION_COOKIE, SessionCookie } from './session-cookie';

function buildCookie(nodeEnv: string): SessionCookie {
  const config = { get: vi.fn().mockReturnValue(nodeEnv) };
  return new SessionCookie(config as unknown as ConfigService<Env, true>);
}

function buildResponse() {
  return { cookie: vi.fn(), clearCookie: vi.fn() };
}

describe('TECH-02 Session cookie', () => {
  it('Given a token, When the cookie is set, Then it uses the session cookie name and the token', () => {
    const response = buildResponse();
    const cookie = buildCookie('development');

    cookie.set(response as unknown as Response, 'signed-token');

    expect(response.cookie).toHaveBeenCalledWith(SESSION_COOKIE, 'signed-token', expect.any(Object));
  });

  it('Given a token, When the cookie is set, Then JavaScript in the page cannot read it', () => {
    const response = buildResponse();
    const cookie = buildCookie('development');

    cookie.set(response as unknown as Response, 'signed-token');

    expect(response.cookie).toHaveBeenCalledWith(
      SESSION_COOKIE,
      'signed-token',
      expect.objectContaining({ httpOnly: true }),
    );
  });

  it('Given the production environment, When the cookie is set, Then it is only sent over HTTPS', () => {
    const response = buildResponse();
    const cookie = buildCookie('production');

    cookie.set(response as unknown as Response, 'signed-token');

    expect(response.cookie).toHaveBeenCalledWith(
      SESSION_COOKIE,
      'signed-token',
      expect.objectContaining({ secure: true }),
    );
  });

  it('Given the development environment, When the cookie is set, Then it is also sent over plain HTTP', () => {
    const response = buildResponse();
    const cookie = buildCookie('development');

    cookie.set(response as unknown as Response, 'signed-token');

    expect(response.cookie).toHaveBeenCalledWith(
      SESSION_COOKIE,
      'signed-token',
      expect.objectContaining({ secure: false }),
    );
  });

  it('Given a token, When the cookie is set, Then it is not sent on cross-site requests', () => {
    const response = buildResponse();
    const cookie = buildCookie('development');

    cookie.set(response as unknown as Response, 'signed-token');

    expect(response.cookie).toHaveBeenCalledWith(
      SESSION_COOKIE,
      'signed-token',
      expect.objectContaining({ sameSite: 'lax' }),
    );
  });

  it('Given a logged-in user, When the cookie is cleared, Then the session cookie is removed', () => {
    const response = buildResponse();
    const cookie = buildCookie('development');

    cookie.clear(response as unknown as Response);

    expect(response.clearCookie).toHaveBeenCalledWith(SESSION_COOKIE, { path: '/' });
  });
});
