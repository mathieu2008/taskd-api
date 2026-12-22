import { describe, it, expect, vi } from 'vitest';
import { NotOfferOwnerError, OfferNotFoundError, TaskNotFoundError } from '../common/domain-error';
import { OfferDetailsRepository } from './offer-details.repository';
import { OfferDetailsService } from './offer-details.service';

function buildTask(overrides: Record<string, unknown> = {}) {
  return {
    id: 'task-1',
    status: 'published',
    selectedCount: 0,
    placesCount: 1,
    deadline: new Date('2027-01-10T00:00:00Z'),
    ...overrides,
  };
}

function buildRepository() {
  return {
    findOffer: vi.fn().mockResolvedValue({ id: 'offer-1', name: 'Website redesign', delegatorId: 'delegator-1' }),
    listTasks: vi.fn().mockResolvedValue([buildTask()]),
    listCandidates: vi.fn().mockResolvedValue([]),
  };
}

function buildService(repository: ReturnType<typeof buildRepository>): OfferDetailsService {
  return new OfferDetailsService(repository as unknown as OfferDetailsRepository);
}

describe('US-16 View an offer', () => {
  it('Given an unknown offer, When the delegator views it, Then an OfferNotFoundError is raised', async () => {
    const repository = buildRepository();
    repository.findOffer.mockResolvedValue(null);
    const service = buildService(repository);

    const result = service.getOffer('delegator-1', 'offer-1');

    await expect(result).rejects.toBeInstanceOf(OfferNotFoundError);
  });

  it('Given an offer of another delegator, When a delegator views it, Then a NotOfferOwnerError is raised', async () => {
    const service = buildService(buildRepository());

    const result = service.getOffer('other-delegator', 'offer-1');

    await expect(result).rejects.toBeInstanceOf(NotOfferOwnerError);
  });

  it('Given an offer owned by the delegator, When they view it, Then the owner identifier is not exposed', async () => {
    const service = buildService(buildRepository());

    const result = await service.getOffer('delegator-1', 'offer-1');

    expect(result).not.toHaveProperty('delegatorId');
  });

  it('Given an offer with two tasks, When the delegator views it, Then the tasks count is two', async () => {
    const repository = buildRepository();
    repository.listTasks.mockResolvedValue([buildTask({ id: 'task-1' }), buildTask({ id: 'task-2' })]);
    const service = buildService(repository);

    const result = await service.getOffer('delegator-1', 'offer-1');

    expect(result.tasksCount).toBe(2);
  });

  it('Given an open task with a free place, a full task and a task in progress, When the offer is viewed, Then one task is available', async () => {
    const repository = buildRepository();
    repository.listTasks.mockResolvedValue([
      buildTask({ id: 'task-1', status: 'published', selectedCount: 0 }),
      buildTask({ id: 'task-2', status: 'selecting', selectedCount: 1 }),
      buildTask({ id: 'task-3', status: 'in_progress', selectedCount: 0 }),
    ]);
    const service = buildService(repository);

    const result = await service.getOffer('delegator-1', 'offer-1');

    expect(result.availableTasksCount).toBe(1);
  });

  it('Given an assigned task, When the offer is viewed, Then its status is in progress', async () => {
    const repository = buildRepository();
    repository.listTasks.mockResolvedValue([buildTask({ status: 'assigned' })]);
    const service = buildService(repository);

    const result = await service.getOffer('delegator-1', 'offer-1');

    expect(result.status).toBe('in_progress');
  });

  it('Given a closed task with an early deadline and two live tasks, When the offer is viewed, Then the next deadline ignores the closed task', async () => {
    const repository = buildRepository();
    repository.listTasks.mockResolvedValue([
      buildTask({ id: 'task-1', status: 'closed', deadline: new Date('2027-01-01T00:00:00Z') }),
      buildTask({ id: 'task-2', deadline: new Date('2027-02-01T00:00:00Z') }),
      buildTask({ id: 'task-3', deadline: new Date('2027-03-01T00:00:00Z') }),
    ]);
    const service = buildService(repository);

    const result = await service.getOffer('delegator-1', 'offer-1');

    expect(result.nextDeadline).toEqual(new Date('2027-02-01T00:00:00Z'));
  });

  it('Given only closed or cancelled tasks, When the offer is viewed, Then there is no next deadline', async () => {
    const repository = buildRepository();
    repository.listTasks.mockResolvedValue([buildTask({ status: 'closed' }), buildTask({ status: 'cancelled' })]);
    const service = buildService(repository);

    const result = await service.getOffer('delegator-1', 'offer-1');

    expect(result.nextDeadline).toBeNull();
  });
});

describe('US-16 List the candidates of a task', () => {
  it('Given an unknown offer, When the delegator lists the candidates, Then an OfferNotFoundError is raised', async () => {
    const repository = buildRepository();
    repository.findOffer.mockResolvedValue(null);
    const service = buildService(repository);

    const result = service.listCandidates('delegator-1', 'offer-1', 'task-1', false);

    await expect(result).rejects.toBeInstanceOf(OfferNotFoundError);
  });

  it('Given an offer of another delegator, When a delegator lists the candidates, Then a NotOfferOwnerError is raised', async () => {
    const service = buildService(buildRepository());

    const result = service.listCandidates('other-delegator', 'offer-1', 'task-1', false);

    await expect(result).rejects.toBeInstanceOf(NotOfferOwnerError);
  });

  it('Given a task that is not part of the offer, When the delegator lists the candidates, Then a TaskNotFoundError is raised', async () => {
    const service = buildService(buildRepository());

    const result = service.listCandidates('delegator-1', 'offer-1', 'other-task', false);

    await expect(result).rejects.toBeInstanceOf(TaskNotFoundError);
  });

  it('Given rejected candidates requested, When the delegator lists the candidates, Then the repository is asked to include them', async () => {
    const repository = buildRepository();
    const service = buildService(repository);

    await service.listCandidates('delegator-1', 'offer-1', 'task-1', true);

    expect(repository.listCandidates).toHaveBeenCalledWith('task-1', true);
  });

  it('Given a motivation message of 300 characters, When the candidates are listed, Then the excerpt is cut to 200 characters', async () => {
    const repository = buildRepository();
    repository.listCandidates.mockResolvedValue([{ id: 'application-1', motivationMessage: 'a'.repeat(300) }]);
    const service = buildService(repository);

    const result = await service.listCandidates('delegator-1', 'offer-1', 'task-1', false);

    expect(result[0]?.motivationExcerpt).toHaveLength(200);
  });

  it('Given a candidate without motivation message, When the candidates are listed, Then the excerpt is null', async () => {
    const repository = buildRepository();
    repository.listCandidates.mockResolvedValue([{ id: 'application-1', motivationMessage: null }]);
    const service = buildService(repository);

    const result = await service.listCandidates('delegator-1', 'offer-1', 'task-1', false);

    expect(result[0]?.motivationExcerpt).toBeNull();
  });
});
