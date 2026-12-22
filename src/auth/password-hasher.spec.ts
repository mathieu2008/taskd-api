import * as bcrypt from 'bcryptjs';
import { beforeEach, describe, it, expect, vi } from 'vitest';
import { BcryptPasswordHasher } from './password-hasher';

// bcrypt is mocked: a real hash costs about a second. The real hashing is covered by the e2e tests.
vi.mock('bcryptjs', () => ({
  hashSync: vi.fn().mockReturnValue('dummy-hash'),
  hash: vi.fn().mockResolvedValue('hashed-password'),
  compare: vi.fn().mockResolvedValue(true),
}));

describe('US-03 Password hashing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('Given a plain password, When it is hashed, Then bcrypt is used with a cost of 12', async () => {
    const hasher = new BcryptPasswordHasher();

    await hasher.hash('Passw0rd1');

    expect(bcrypt.hash).toHaveBeenCalledWith('Passw0rd1', 12);
  });

  it('Given a plain password, When it is hashed, Then the hash is returned', async () => {
    const hasher = new BcryptPasswordHasher();

    const result = await hasher.hash('Passw0rd1');

    expect(result).toBe('hashed-password');
  });

  it('Given a hasher being created, When it starts, Then a dummy hash is prepared with a cost of 12', () => {
    const expectedCost = 12;

    new BcryptPasswordHasher();

    expect(bcrypt.hashSync).toHaveBeenCalledWith(expect.any(String), expectedCost);
  });

  it('Given a password and its hash, When they are compared, Then bcrypt receives both', async () => {
    const hasher = new BcryptPasswordHasher();

    await hasher.verify('Passw0rd1', 'hashed-password');

    expect(bcrypt.compare).toHaveBeenCalledWith('Passw0rd1', 'hashed-password');
  });

  it('Given a password that does not match, When it is verified, Then false is returned', async () => {
    vi.mocked(bcrypt.compare).mockResolvedValueOnce(false as never);
    const hasher = new BcryptPasswordHasher();

    const result = await hasher.verify('Wrong1234', 'hashed-password');

    expect(result).toBe(false);
  });

  it('Given an unknown email, When the password is burned, Then it is compared with the dummy hash', async () => {
    const hasher = new BcryptPasswordHasher();

    await hasher.burn('Passw0rd1');

    expect(bcrypt.compare).toHaveBeenCalledWith('Passw0rd1', 'dummy-hash');
  });

  it('Given an unknown email, When the password is burned, Then nothing is returned', async () => {
    const hasher = new BcryptPasswordHasher();

    const result = await hasher.burn('Passw0rd1');

    expect(result).toBeUndefined();
  });
});
