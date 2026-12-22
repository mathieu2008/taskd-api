import { Logger } from '@nestjs/common';
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { ApplicationsRepository } from './applications.repository';
import { SelectionExpiryService } from './selection-expiry.service';

const TEN_MINUTES = 10 * 60 * 1000;

function buildRepository(count = 0) {
  return { expireOverdueSelections: vi.fn().mockResolvedValue(count) };
}

function buildService(repository: ReturnType<typeof buildRepository>): SelectionExpiryService {
  return new SelectionExpiryService(repository as unknown as ApplicationsRepository);
}

describe('US-18 Expire the selections without answer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('Given a service that just started, When the application bootstraps, Then the expiry runs immediately', () => {
    const repository = buildRepository();
    const service = buildService(repository);

    service.onApplicationBootstrap();

    expect(repository.expireOverdueSelections).toHaveBeenCalledTimes(1);
  });

  it('Given a bootstrapped service, When ten minutes pass, Then the expiry runs a second time', () => {
    const repository = buildRepository();
    const service = buildService(repository);
    service.onApplicationBootstrap();

    vi.advanceTimersByTime(TEN_MINUTES);

    expect(repository.expireOverdueSelections).toHaveBeenCalledTimes(2);
  });

  it('Given a destroyed service, When ten minutes pass, Then the expiry does not run again', () => {
    const repository = buildRepository();
    const service = buildService(repository);
    service.onApplicationBootstrap();
    service.onModuleDestroy();

    vi.advanceTimersByTime(TEN_MINUTES);

    expect(repository.expireOverdueSelections).toHaveBeenCalledTimes(1);
  });

  it('Given a service never started, When it is destroyed, Then nothing fails', () => {
    const service = buildService(buildRepository());

    const action = () => service.onModuleDestroy();

    expect(action).not.toThrow();
  });

  it('Given two expired selections, When the expiry runs, Then the count is logged', async () => {
    const logSpy = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    const service = buildService(buildRepository(2));

    service.onApplicationBootstrap();
    await vi.advanceTimersByTimeAsync(0);

    expect(logSpy).toHaveBeenCalledWith('2 sélection(s) expirée(s)');
  });

  it('Given no expired selection, When the expiry runs, Then nothing is logged', async () => {
    const logSpy = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    const service = buildService(buildRepository(0));

    service.onApplicationBootstrap();
    await vi.advanceTimersByTimeAsync(0);

    expect(logSpy).not.toHaveBeenCalled();
  });

  it('Given a repository that fails, When the expiry runs, Then the error is logged', async () => {
    const errorSpy = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const repository = buildRepository();
    repository.expireOverdueSelections.mockRejectedValue(new Error('database down'));
    const service = buildService(repository);

    service.onApplicationBootstrap();
    await vi.advanceTimersByTimeAsync(0);

    expect(errorSpy).toHaveBeenCalledWith('Expiration échouée', expect.stringContaining('database down'));
  });
});
