import { BadRequestException } from '@nestjs/common';
import { describe, it, expect, vi } from 'vitest';
import { TaskNotFoundError } from '../common/domain-error';
import { OpenTasksRepository } from './open-tasks.repository';
import { OpenTasksService } from './open-tasks.service';

const SKILL_A = '3f2b8c1e-5a4d-4e6f-9b7a-1c2d3e4f5a6b';
const SKILL_B = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';

function buildRepository() {
  return {
    listOpen: vi.fn().mockResolvedValue({ items: [{ id: 'task-1' }], total: 1 }),
    findOpen: vi.fn().mockResolvedValue({ id: 'task-1', name: 'Design the landing page' }),
  };
}

function buildService(repository: ReturnType<typeof buildRepository>): OpenTasksService {
  return new OpenTasksService(repository as unknown as OpenTasksRepository);
}

describe('US-20 Browse open tasks', () => {
  it('Given no pagination, When the open tasks are listed, Then the first page is returned', async () => {
    const service = buildService(buildRepository());

    const result = await service.list({});

    expect(result.page).toBe(1);
  });

  it('Given no pagination, When the open tasks are listed, Then ten tasks per page are requested', async () => {
    const service = buildService(buildRepository());

    const result = await service.list({});

    expect(result.pageSize).toBe(10);
  });

  it('Given a repository with one task, When the open tasks are listed, Then the items and the total are returned', async () => {
    const service = buildService(buildRepository());

    const result = await service.list({});

    expect(result).toEqual({ items: [{ id: 'task-1' }], page: 1, pageSize: 10, total: 1 });
  });

  it('Given a search of one character, When the open tasks are listed, Then the search is ignored', async () => {
    const repository = buildRepository();
    const service = buildService(repository);

    await service.list({ q: 'a' });

    expect(repository.listOpen).toHaveBeenCalledWith(expect.objectContaining({ search: undefined }));
  });

  it('Given a search with accents and capitals, When the open tasks are listed, Then the search is normalized', async () => {
    const repository = buildRepository();
    const service = buildService(repository);

    await service.list({ q: 'Éléphant' });

    expect(repository.listOpen).toHaveBeenCalledWith(expect.objectContaining({ search: 'elephant' }));
  });

  it('Given a search containing an underscore, When the open tasks are listed, Then the underscore is escaped', async () => {
    const repository = buildRepository();
    const service = buildService(repository);

    await service.list({ q: 'web_design' });

    expect(repository.listOpen).toHaveBeenCalledWith(expect.objectContaining({ search: 'web\\_design' }));
  });

  it('Given two skill identifiers separated by a comma, When the open tasks are listed, Then both are filtered', async () => {
    const repository = buildRepository();
    const service = buildService(repository);

    await service.list({ skillIds: `${SKILL_A}, ${SKILL_B}` });

    expect(repository.listOpen).toHaveBeenCalledWith(expect.objectContaining({ skillIds: [SKILL_A, SKILL_B] }));
  });

  it('Given no skill filter, When the open tasks are listed, Then the skill list is empty', async () => {
    const repository = buildRepository();
    const service = buildService(repository);

    await service.list({});

    expect(repository.listOpen).toHaveBeenCalledWith(expect.objectContaining({ skillIds: [] }));
  });

  it('Given a skill identifier that is not a UUID, When the open tasks are listed, Then a BadRequestException is raised', async () => {
    const service = buildService(buildRepository());

    const result = service.list({ skillIds: 'not-a-uuid' });

    await expect(result).rejects.toBeInstanceOf(BadRequestException);
  });

  it('Given a page and a page size, When the open tasks are listed, Then they are passed to the repository', async () => {
    const repository = buildRepository();
    const service = buildService(repository);

    await service.list({ page: 3, pageSize: 20 });

    expect(repository.listOpen).toHaveBeenCalledWith({ search: undefined, skillIds: [], page: 3, pageSize: 20 });
  });
});

describe('US-21 View an open task', () => {
  it('Given an unknown task, When a collaborator views it, Then a TaskNotFoundError is raised', async () => {
    const repository = buildRepository();
    repository.findOpen.mockResolvedValue(null);
    const service = buildService(repository);

    const result = service.get('task-1', 'collaborator-1');

    await expect(result).rejects.toBeInstanceOf(TaskNotFoundError);
  });

  it('Given an open task, When a collaborator views it, Then the task is returned', async () => {
    const service = buildService(buildRepository());

    const result = await service.get('task-1', 'collaborator-1');

    expect(result).toEqual({ id: 'task-1', name: 'Design the landing page' });
  });

  it('Given an open task, When a collaborator views it, Then the viewer is passed to the repository', async () => {
    const repository = buildRepository();
    const service = buildService(repository);

    await service.get('task-1', 'collaborator-1');

    expect(repository.findOpen).toHaveBeenCalledWith('task-1', 'collaborator-1');
  });
});
