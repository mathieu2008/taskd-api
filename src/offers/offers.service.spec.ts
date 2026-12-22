import { describe, it, expect, vi } from 'vitest';
import { InvalidBudgetError } from '../common/domain-error';
import { OffersRepository } from './offers.repository';
import { OffersService } from './offers.service';

function buildRepository() {
  return {
    create: vi.fn().mockResolvedValue({ id: 'offer-1' }),
    listByDelegator: vi.fn().mockResolvedValue({ items: [{ id: 'offer-1' }], total: 1 }),
  };
}

function buildService(repository: ReturnType<typeof buildRepository>): OffersService {
  return new OffersService(repository as unknown as OffersRepository);
}

describe('US-10 Create an offer', () => {
  it('Given a minimum budget equal to the maximum, When the delegator creates an offer, Then an InvalidBudgetError is raised', async () => {
    const service = buildService(buildRepository());
    const input = { name: 'Website redesign', minBudget: 100_000, maxBudget: 100_000 };

    const result = service.create('delegator-1', input);

    await expect(result).rejects.toBeInstanceOf(InvalidBudgetError);
  });

  it('Given a minimum budget above the maximum, When the delegator creates an offer, Then an InvalidBudgetError is raised', async () => {
    const service = buildService(buildRepository());
    const input = { name: 'Website redesign', minBudget: 300_000, maxBudget: 100_000 };

    const result = service.create('delegator-1', input);

    await expect(result).rejects.toBeInstanceOf(InvalidBudgetError);
  });

  it('Given a valid offer, When the delegator creates it, Then the repository receives the delegator identifier', async () => {
    const repository = buildRepository();
    const service = buildService(repository);
    const input = { name: 'Website redesign', minBudget: 100_000, maxBudget: 500_000 };

    await service.create('delegator-1', input);

    expect(repository.create).toHaveBeenCalledWith({ ...input, delegatorId: 'delegator-1' });
  });

  it('Given a valid offer, When the delegator creates it, Then the created offer is returned', async () => {
    const service = buildService(buildRepository());
    const input = { name: 'Website redesign', minBudget: 100_000, maxBudget: 500_000 };

    const result = await service.create('delegator-1', input);

    expect(result).toEqual({ id: 'offer-1' });
  });
});

describe('US-15 List and filter my offers', () => {
  it('Given no pagination, When the delegator lists their offers, Then the first page is returned', async () => {
    const service = buildService(buildRepository());

    const result = await service.listMine('delegator-1', {});

    expect(result.page).toBe(1);
  });

  it('Given no pagination, When the delegator lists their offers, Then five offers per page are requested', async () => {
    const service = buildService(buildRepository());

    const result = await service.listMine('delegator-1', {});

    expect(result.pageSize).toBe(5);
  });

  it('Given a repository with one offer, When the delegator lists their offers, Then the items and the total are returned', async () => {
    const service = buildService(buildRepository());

    const result = await service.listMine('delegator-1', {});

    expect(result).toEqual({ items: [{ id: 'offer-1' }], page: 1, pageSize: 5, total: 1 });
  });

  it('Given a search of one character, When the delegator lists their offers, Then the search is ignored', async () => {
    const repository = buildRepository();
    const service = buildService(repository);

    await service.listMine('delegator-1', { q: 'a' });

    expect(repository.listByDelegator).toHaveBeenCalledWith(
      'delegator-1',
      expect.objectContaining({ search: undefined }),
    );
  });

  it('Given a search with accents and capitals, When the delegator lists their offers, Then the search is normalized', async () => {
    const repository = buildRepository();
    const service = buildService(repository);

    await service.listMine('delegator-1', { q: 'Éléphant' });

    expect(repository.listByDelegator).toHaveBeenCalledWith(
      'delegator-1',
      expect.objectContaining({ search: 'elephant' }),
    );
  });

  it('Given a search surrounded by spaces, When the delegator lists their offers, Then the spaces are removed', async () => {
    const repository = buildRepository();
    const service = buildService(repository);

    await service.listMine('delegator-1', { q: '  Logo  ' });

    expect(repository.listByDelegator).toHaveBeenCalledWith(
      'delegator-1',
      expect.objectContaining({ search: 'logo' }),
    );
  });

  it('Given a search containing a percent sign, When the delegator lists their offers, Then the sign is escaped', async () => {
    const repository = buildRepository();
    const service = buildService(repository);

    await service.listMine('delegator-1', { q: '50%' });

    expect(repository.listByDelegator).toHaveBeenCalledWith(
      'delegator-1',
      expect.objectContaining({ search: '50\\%' }),
    );
  });

  it('Given a status and a page, When the delegator lists their offers, Then they are passed to the repository', async () => {
    const repository = buildRepository();
    const service = buildService(repository);

    await service.listMine('delegator-1', { status: 'in_progress', page: 2, pageSize: 10 });

    expect(repository.listByDelegator).toHaveBeenCalledWith(
      'delegator-1',
      { search: undefined, status: 'in_progress', page: 2, pageSize: 10 },
    );
  });
});
