import { describe, it, expect, vi } from 'vitest';
import type { JobProfileDto } from './dto/job-profile.dto';
import { JobProfilesController } from './job-profiles.controller';
import type { JobProfilesService } from './job-profiles.service';

const request = { user: { sub: 'user-1' } };
const dto = { title: 'Developer' } as unknown as JobProfileDto;

function buildService() {
  return {
    list: vi.fn().mockResolvedValue([{ id: 'profile-1' }]),
    add: vi.fn().mockResolvedValue({ id: 'profile-1' }),
    rename: vi.fn().mockResolvedValue({ id: 'profile-1', title: 'Developer' }),
    remove: vi.fn().mockResolvedValue(undefined),
  };
}

function buildController(service: ReturnType<typeof buildService>): JobProfilesController {
  return new JobProfilesController(service as unknown as JobProfilesService);
}

describe('US-07 Declare job profiles (controller)', () => {
  it('Given a collaborator, When they list their profiles, Then the service receives the user', async () => {
    const service = buildService();
    const controller = buildController(service);

    await controller.list(request);

    expect(service.list).toHaveBeenCalledWith('user-1');
  });

  it('Given a collaborator, When they list their profiles, Then the profiles are returned', async () => {
    const controller = buildController(buildService());

    const result = await controller.list(request);

    expect(result).toEqual([{ id: 'profile-1' }]);
  });

  it('Given a title, When the collaborator adds a profile, Then the service receives the user and the title', async () => {
    const service = buildService();
    const controller = buildController(service);

    await controller.add(dto, request);

    expect(service.add).toHaveBeenCalledWith('user-1', 'Developer');
  });

  it('Given a title, When the collaborator adds a profile, Then the created profile is returned', async () => {
    const controller = buildController(buildService());

    const result = await controller.add(dto, request);

    expect(result).toEqual({ id: 'profile-1' });
  });

  it('Given a profile and a new title, When the collaborator renames it, Then the service receives the user, the profile and the title', async () => {
    const service = buildService();
    const controller = buildController(service);

    await controller.rename('profile-1', dto, request);

    expect(service.rename).toHaveBeenCalledWith('user-1', 'profile-1', 'Developer');
  });

  it('Given a profile and a new title, When the collaborator renames it, Then the renamed profile is returned', async () => {
    const controller = buildController(buildService());

    const result = await controller.rename('profile-1', dto, request);

    expect(result).toEqual({ id: 'profile-1', title: 'Developer' });
  });

  it('Given a profile, When the collaborator removes it, Then the service receives the user and the profile', async () => {
    const service = buildService();
    const controller = buildController(service);

    await controller.remove('profile-1', request);

    expect(service.remove).toHaveBeenCalledWith('user-1', 'profile-1');
  });
});
