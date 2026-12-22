import { describe, it, expect, vi } from 'vitest';
import type { ListOpenTasksQuery } from './dto/list-open-tasks.query';
import { OpenTasksController } from './open-tasks.controller';
import { OpenTasksService } from './open-tasks.service';

const user = { sub: 'collaborator-1' };

function buildService() {
  return {
    list: vi.fn().mockResolvedValue({ items: [{ id: 'task-1' }], page: 1, pageSize: 10, total: 1 }),
    get: vi.fn().mockResolvedValue({ id: 'task-1' }),
  };
}

function buildController(service: ReturnType<typeof buildService>): OpenTasksController {
  return new OpenTasksController(service as unknown as OpenTasksService);
}

describe('US-20 Browse open tasks (controller)', () => {
  it('Given a query, When a collaborator lists the open tasks, Then the service receives the query', async () => {
    const service = buildService();
    const controller = buildController(service);
    const query = { q: 'design' } as unknown as ListOpenTasksQuery;

    await controller.list(query);

    expect(service.list).toHaveBeenCalledWith(query);
  });

  it('Given a query, When a collaborator lists the open tasks, Then the page of tasks is returned', async () => {
    const controller = buildController(buildService());
    const query = {} as unknown as ListOpenTasksQuery;

    const result = await controller.list(query);

    expect(result).toEqual({ items: [{ id: 'task-1' }], page: 1, pageSize: 10, total: 1 });
  });
});

describe('US-21 View an open task (controller)', () => {
  it('Given a task identifier, When a collaborator views it, Then the service receives the task and the viewer', async () => {
    const service = buildService();
    const controller = buildController(service);

    await controller.get('task-1', user);

    expect(service.get).toHaveBeenCalledWith('task-1', 'collaborator-1');
  });

  it('Given a task identifier, When a collaborator views it, Then the task is returned', async () => {
    const controller = buildController(buildService());

    const result = await controller.get('task-1', user);

    expect(result).toEqual({ id: 'task-1' });
  });
});
