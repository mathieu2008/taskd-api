import { ExecutionContext } from '@nestjs/common';
import { describe, it, expect, vi } from 'vitest';
import { NotAuthenticatedError } from './auth.errors';
import { JwtAuthGuard } from './jwt-auth.guard';
import { SESSION_COOKIE } from './session-cookie';
import type { SessionTokens } from './session-tokens';

type RequestLike = { cookies?: Record<string, unknown>; user?: unknown };

function buildContext(request: RequestLike): ExecutionContext {
  return { switchToHttp: () => ({ getRequest: () => request }) } as unknown as ExecutionContext;
}

function buildTokens(payload: unknown) {
  return { verify: vi.fn().mockResolvedValue(payload) };
}

function buildGuard(tokens: ReturnType<typeof buildTokens>): JwtAuthGuard {
  return new JwtAuthGuard(tokens as unknown as SessionTokens);
}

describe('US-05 Protect the routes with a session cookie', () => {
  it('Given a request without cookies, When access is checked, Then a NotAuthenticatedError is raised', async () => {
    const guard = buildGuard(buildTokens({ sub: 'user-1' }));
    const context = buildContext({});

    const result = guard.canActivate(context);

    await expect(result).rejects.toBeInstanceOf(NotAuthenticatedError);
  });

  it('Given a request without the session cookie, When access is checked, Then a NotAuthenticatedError is raised', async () => {
    const guard = buildGuard(buildTokens({ sub: 'user-1' }));
    const context = buildContext({ cookies: { theme: 'dark' } });

    const result = guard.canActivate(context);

    await expect(result).rejects.toBeInstanceOf(NotAuthenticatedError);
  });

  it('Given a session cookie that is not a string, When access is checked, Then a NotAuthenticatedError is raised', async () => {
    const guard = buildGuard(buildTokens({ sub: 'user-1' }));
    const context = buildContext({ cookies: { [SESSION_COOKIE]: 123 } });

    const result = guard.canActivate(context);

    await expect(result).rejects.toBeInstanceOf(NotAuthenticatedError);
  });

  it('Given a token that is not valid anymore, When access is checked, Then a NotAuthenticatedError is raised', async () => {
    const guard = buildGuard(buildTokens(null));
    const context = buildContext({ cookies: { [SESSION_COOKIE]: 'expired-token' } });

    const result = guard.canActivate(context);

    await expect(result).rejects.toBeInstanceOf(NotAuthenticatedError);
  });

  it('Given a valid session cookie, When access is checked, Then access is granted', async () => {
    const guard = buildGuard(buildTokens({ sub: 'user-1' }));
    const context = buildContext({ cookies: { [SESSION_COOKIE]: 'good-token' } });

    const result = await guard.canActivate(context);

    expect(result).toBe(true);
  });

  it('Given a valid session cookie, When access is checked, Then the cookie token is verified', async () => {
    const tokens = buildTokens({ sub: 'user-1' });
    const guard = buildGuard(tokens);
    const context = buildContext({ cookies: { [SESSION_COOKIE]: 'good-token' } });

    await guard.canActivate(context);

    expect(tokens.verify).toHaveBeenCalledWith('good-token');
  });

  it('Given a valid session cookie, When access is checked, Then the session payload is attached to the request', async () => {
    const guard = buildGuard(buildTokens({ sub: 'user-1' }));
    const request: RequestLike = { cookies: { [SESSION_COOKIE]: 'good-token' } };

    await guard.canActivate(buildContext(request));

    expect(request.user).toEqual({ sub: 'user-1' });
  });

  it('Given a token that is not valid anymore, When access is checked, Then no user is attached to the request', async () => {
    const guard = buildGuard(buildTokens(null));
    const request: RequestLike = { cookies: { [SESSION_COOKIE]: 'expired-token' } };

    await guard.canActivate(buildContext(request)).catch(() => undefined);

    expect(request.user).toBeUndefined();
  });
});
