import { describe, it, expect, vi } from 'vitest';
import type { CreateTaskDto } from './dto/create-task.dto';
import { TasksController } from './tasks.controller';
import { TasksService } from './tasks.service';

const user = { sub: 'delegator-1' };

function buildService() {
  return { create: vi.fn().mockResolvedValue({ id: 'task-1' }) };
}

function buildController(service: ReturnType<typeof buildService>): TasksController {
  return new TasksController(service as unknown as TasksService);
}

describe('US-11 Create a task (controller)', () => {
  it('Given a task to create, When the delegator submits it, Then the service receives the user, the offer and the task', async () => {
    const service = buildService();
    const controller = buildController(service);
    const dto = { name: 'Design the landing page' } as unknown as CreateTaskDto;

    await controller.create('offer-1', dto, user);

    expect(service.create).toHaveBeenCalledWith('delegator-1', 'offer-1', dto);
  });

  it('Given a task to create, When the delegator submits it, Then the created task is returned', async () => {
    const controller = buildController(buildService());
    const dto = { name: 'Design the landing page' } as unknown as CreateTaskDto;

    const result = await controller.create('offer-1', dto, user);

    expect(result).toEqual({ id: 'task-1' });
  });
});
