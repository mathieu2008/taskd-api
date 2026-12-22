import { ExecutionContext } from '@nestjs/common';
import { ROUTE_ARGS_METADATA } from '@nestjs/common/constants';
import { describe, it, expect } from 'vitest';
import { CurrentUser } from './current-user.decorator';

type ArgMetadata = { factory: (data: unknown, context: ExecutionContext) => unknown };

function getFactory(): ArgMetadata['factory'] {
  class Probe {
    handle(@CurrentUser() _user: unknown) {
      return _user;
    }
  }
  const metadata = Reflect.getMetadata(ROUTE_ARGS_METADATA, Probe, 'handle') as Record<string, ArgMetadata>;
  return Object.values(metadata)[0]!.factory;
}

function buildContext(request: { user?: unknown }): ExecutionContext {
  return { switchToHttp: () => ({ getRequest: () => request }) } as unknown as ExecutionContext;
}

describe('US-05 Read the authenticated user from the request', () => {
  it('Given a request carrying a user, When the decorator is resolved, Then it returns that user', () => {
    const factory = getFactory();
    const context = buildContext({ user: { sub: 'user-1' } });

    const result = factory(undefined, context);

    expect(result).toEqual({ sub: 'user-1' });
  });

  it('Given a request without user, When the decorator is resolved, Then it returns undefined', () => {
    const factory = getFactory();
    const context = buildContext({});

    const result = factory(undefined, context);

    expect(result).toBeUndefined();
  });
});
