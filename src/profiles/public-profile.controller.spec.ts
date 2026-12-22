import { describe, it, expect, vi } from 'vitest';
import type { PublicProfileQuery } from './dto/public-profile.query';
import { PublicProfileController } from './public-profile.controller';
import type { PublicProfileService } from './public-profile.service';

const request = { user: { sub: 'viewer-1' } };

function buildService() {
  return { get: vi.fn().mockResolvedValue({ id: 'collaborator-1' }) };
}

function buildController(service: ReturnType<typeof buildService>): PublicProfileController {
  return new PublicProfileController(service as unknown as PublicProfileService);
}

describe('US-09 View a public profile (controller)', () => {
  it('Given a task in the query, When a delegator views a profile, Then the service receives the viewer, the profile and the task', async () => {
    const service = buildService();
    const controller = buildController(service);
    const query = { taskId: 'task-1' } as unknown as PublicProfileQuery;

    await controller.get('collaborator-1', query, request);

    expect(service.get).toHaveBeenCalledWith('viewer-1', 'collaborator-1', 'task-1');
  });

  it('Given no task in the query, When a delegator views a profile, Then the service receives no task', async () => {
    const service = buildService();
    const controller = buildController(service);
    const query = {} as unknown as PublicProfileQuery;

    await controller.get('collaborator-1', query, request);

    expect(service.get).toHaveBeenCalledWith('viewer-1', 'collaborator-1', undefined);
  });

  it('Given a profile, When a delegator views it, Then the profile is returned', async () => {
    const controller = buildController(buildService());
    const query = {} as unknown as PublicProfileQuery;

    const result = await controller.get('collaborator-1', query, request);

    expect(result).toEqual({ id: 'collaborator-1' });
  });
});
