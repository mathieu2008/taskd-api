import type { JwtService } from '@nestjs/jwt';
import { describe, it, expect, vi } from 'vitest';
import type { User } from '../users/user.types';
import { SessionTokens } from './session-tokens';

const user = { id: 'user-1', roles: ['delegator'] } as unknown as User;

function buildJwt() {
  return {
    signAsync: vi.fn().mockResolvedValue('signed-token'),
    verifyAsync: vi.fn().mockResolvedValue({ sub: 'user-1', roles: ['delegator'] }),
  };
}

function buildTokens(jwt: ReturnType<typeof buildJwt>): SessionTokens {
  return new SessionTokens(jwt as unknown as JwtService);
}

describe('US-05 Session tokens', () => {
  it('Given a user, When a token is signed, Then it carries the user identifier and roles', async () => {
    const jwt = buildJwt();
    const tokens = buildTokens(jwt);

    await tokens.sign(user);

    expect(jwt.signAsync).toHaveBeenCalledWith({ sub: 'user-1', roles: ['delegator'] });
  });

  it('Given a user, When a token is signed, Then the signed token is returned', async () => {
    const tokens = buildTokens(buildJwt());

    const result = await tokens.sign(user);

    expect(result).toBe('signed-token');
  });

  it('Given a valid token, When it is verified, Then its payload is returned', async () => {
    const tokens = buildTokens(buildJwt());

    const result = await tokens.verify('signed-token');

    expect(result).toEqual({ sub: 'user-1', roles: ['delegator'] });
  });

  it('Given an expired or forged token, When it is verified, Then null is returned', async () => {
    const jwt = buildJwt();
    jwt.verifyAsync.mockRejectedValue(new Error('invalid signature'));
    const tokens = buildTokens(jwt);

    const result = await tokens.verify('forged-token');

    expect(result).toBeNull();
  });
});
