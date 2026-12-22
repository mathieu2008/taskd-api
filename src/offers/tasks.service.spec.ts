import { describe, it, expect, vi } from 'vitest';
import { DomainError, InvalidBudgetError, InvalidDeadlineError } from '../common/domain-error';
import type { CreateTaskDto } from './dto/create-task.dto';
import { TasksRepository } from './tasks.repository';
import { TasksService } from './tasks.service';

const DAY = 24 * 3_600_000;

function buildDto(overrides: Record<string, unknown> = {}): CreateTaskDto {
  return {
    name: 'Design the landing page',
    description: 'Create the mockups of the main screens of the landing page.',
    deadline: new Date(Date.now() + 3 * DAY).toISOString(),
    minBudget: 50_000,
    maxBudget: 150_000,
    requiredLevel: 'intermediate',
    skillIds: ['skill-1', 'skill-2'],
    ...overrides,
  } as unknown as CreateTaskDto;
}

function buildRepository() {
  return { create: vi.fn().mockResolvedValue({ id: 'task-1' }) };
}

function buildService(repository: ReturnType<typeof buildRepository>): TasksService {
  return new TasksService(repository as unknown as TasksRepository);
}

describe('US-11 Create a task', () => {
  it('Given a minimum budget equal to the maximum, When the delegator creates the task, Then an InvalidBudgetError is raised', () => {
    const service = buildService(buildRepository());
    const dto = buildDto({ minBudget: 100_000, maxBudget: 100_000 });

    const action = () => service.create('delegator-1', 'offer-1', dto);

    expect(action).toThrow(InvalidBudgetError);
  });

  it('Given a minimum budget above the maximum, When the delegator creates the task, Then an InvalidBudgetError is raised', () => {
    const service = buildService(buildRepository());
    const dto = buildDto({ minBudget: 200_000, maxBudget: 100_000 });

    const action = () => service.create('delegator-1', 'offer-1', dto);

    expect(action).toThrow(InvalidBudgetError);
  });

  it('Given a deadline in the past, When the delegator creates the task, Then an InvalidDeadlineError is raised', () => {
    const service = buildService(buildRepository());
    const dto = buildDto({ deadline: new Date(Date.now() - DAY).toISOString() });

    const action = () => service.create('delegator-1', 'offer-1', dto);

    expect(action).toThrow(InvalidDeadlineError);
  });

  it('Given a deadline set to today, When the delegator creates the task, Then an InvalidDeadlineError is raised', () => {
    const service = buildService(buildRepository());
    const dto = buildDto({ deadline: new Date().toISOString() });

    const action = () => service.create('delegator-1', 'offer-1', dto);

    expect(action).toThrow(InvalidDeadlineError);
  });

  it('Given the same skill selected twice, When the delegator creates the task, Then a domain error is raised', () => {
    const service = buildService(buildRepository());
    const dto = buildDto({ skillIds: ['skill-1', 'skill-1'] });

    const action = () => service.create('delegator-1', 'offer-1', dto);

    expect(action).toThrow(DomainError);
  });

  it('Given a valid task, When the delegator creates it, Then the repository receives the offer and the delegator', async () => {
    const repository = buildRepository();
    const service = buildService(repository);
    const dto = buildDto();

    await service.create('delegator-1', 'offer-1', dto);

    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({ offerId: 'offer-1', delegatorId: 'delegator-1' }),
    );
  });

  it('Given a valid task, When the delegator creates it, Then the created task is returned', async () => {
    const service = buildService(buildRepository());
    const dto = buildDto();

    const result = await service.create('delegator-1', 'offer-1', dto);

    expect(result).toEqual({ id: 'task-1' });
  });

  it('Given a task to publish, When the delegator creates it, Then its status is published', async () => {
    const repository = buildRepository();
    const service = buildService(repository);
    const dto = buildDto({ publish: true });

    await service.create('delegator-1', 'offer-1', dto);

    expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ status: 'published' }));
  });

  it('Given a task not to publish, When the delegator creates it, Then its status is draft', async () => {
    const repository = buildRepository();
    const service = buildService(repository);
    const dto = buildDto({ publish: false });

    await service.create('delegator-1', 'offer-1', dto);

    expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ status: 'draft' }));
  });

  it('Given no number of places, When the delegator creates the task, Then one place is requested', async () => {
    const repository = buildRepository();
    const service = buildService(repository);
    const dto = buildDto();

    await service.create('delegator-1', 'offer-1', dto);

    expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ placesCount: 1 }));
  });

  it('Given three places requested, When the delegator creates the task, Then three places are stored', async () => {
    const repository = buildRepository();
    const service = buildService(repository);
    const dto = buildDto({ placesCount: 3 });

    await service.create('delegator-1', 'offer-1', dto);

    expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ placesCount: 3 }));
  });
});
