import { describe, it, expect, vi } from 'vitest';
import { ApplicationsController } from './applications.controller';
import { ApplicationsService } from './applications.service';
import type { CreateApplicationDto } from './dto/create-application.dto';
import type { DecideApplicationDto } from './dto/decide-application.dto';
import type { RespondSelectionDto } from './dto/respond-selection.dto';

const user = { sub: 'user-1' };

function buildService() {
  return {
    apply: vi.fn().mockResolvedValue({ id: 'application-1' }),
    respond: vi.fn().mockResolvedValue({ id: 'responded' }),
    withdraw: vi.fn().mockResolvedValue({ id: 'withdrawn' }),
    decide: vi.fn().mockResolvedValue({ id: 'decided' }),
  };
}

function buildController(service: ReturnType<typeof buildService>): ApplicationsController {
  return new ApplicationsController(service as unknown as ApplicationsService);
}

describe('US-22 Apply to a task (controller)', () => {
  it('Given a motivation message, When the collaborator applies, Then the service receives the task, the user and the message', async () => {
    const service = buildService();
    const controller = buildController(service);
    const dto = { motivationMessage: 'Available on Monday' } as unknown as CreateApplicationDto;

    await controller.apply('task-1', dto, user);

    expect(service.apply).toHaveBeenCalledWith('task-1', 'user-1', 'Available on Monday');
  });

  it('Given a valid application, When the collaborator applies, Then the created application is returned', async () => {
    const controller = buildController(buildService());
    const dto = {} as unknown as CreateApplicationDto;

    const result = await controller.apply('task-1', dto, user);

    expect(result).toEqual({ id: 'application-1' });
  });

  it('Given an application to withdraw, When the collaborator withdraws, Then the service receives the task and the user', async () => {
    const service = buildService();
    const controller = buildController(service);

    await controller.withdraw('task-1', user);

    expect(service.withdraw).toHaveBeenCalledWith('task-1', 'user-1');
  });

  it('Given an application to withdraw, When the collaborator withdraws, Then the withdrawn application is returned', async () => {
    const controller = buildController(buildService());

    const result = await controller.withdraw('task-1', user);

    expect(result).toEqual({ id: 'withdrawn' });
  });
});

describe('US-18 Respond to a selection (controller)', () => {
  it('Given a decision, When the collaborator responds, Then the service receives the task, the user and the decision', async () => {
    const service = buildService();
    const controller = buildController(service);
    const dto = { decision: 'accepted' } as unknown as RespondSelectionDto;

    await controller.respond('task-1', dto, user);

    expect(service.respond).toHaveBeenCalledWith('task-1', 'user-1', 'accepted');
  });

  it('Given a decision, When the collaborator responds, Then the service result is returned', async () => {
    const controller = buildController(buildService());
    const dto = { decision: 'declined' } as unknown as RespondSelectionDto;

    const result = await controller.respond('task-1', dto, user);

    expect(result).toEqual({ id: 'responded' });
  });
});

describe('US-17 Accept or reject an application (controller)', () => {
  it('Given a decision on a candidate, When the delegator decides, Then the service receives the task, the candidate, the delegator and the decision', async () => {
    const service = buildService();
    const controller = buildController(service);
    const dto = { status: 'selected', agreedAmount: 100_000 } as unknown as DecideApplicationDto;

    await controller.decide('task-1', 'collaborator-1', dto, user);

    expect(service.decide).toHaveBeenCalledWith('task-1', 'collaborator-1', 'user-1', dto);
  });

  it('Given a decision on a candidate, When the delegator decides, Then the service result is returned', async () => {
    const controller = buildController(buildService());
    const dto = { status: 'rejected' } as unknown as DecideApplicationDto;

    const result = await controller.decide('task-1', 'collaborator-1', dto, user);

    expect(result).toEqual({ id: 'decided' });
  });
});
