import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { describe, it, expect, vi } from 'vitest';
import type { JobProfilesRepository } from './job-profiles.repository';
import { JobProfilesService } from './job-profiles.service';

function buildRepository() {
  return {
    list: vi.fn().mockResolvedValue([{ id: 'profile-1', title: 'Developer' }]),
    add: vi.fn().mockResolvedValue({ kind: 'created', profile: { id: 'profile-1', title: 'Developer' } }),
    rename: vi.fn().mockResolvedValue({ kind: 'renamed', profile: { id: 'profile-1', title: 'Designer' } }),
    remove: vi.fn().mockResolvedValue(true),
  };
}

function buildService(repository: ReturnType<typeof buildRepository>): JobProfilesService {
  return new JobProfilesService(repository as unknown as JobProfilesRepository);
}

describe('US-07 Declare job profiles', () => {
  it('Given a collaborator with one profile, When the profiles are listed, Then the profiles are returned', async () => {
    const service = buildService(buildRepository());

    const result = await service.list('collaborator-1');

    expect(result).toEqual([{ id: 'profile-1', title: 'Developer' }]);
  });

  it('Given a new title, When the collaborator adds a profile, Then the repository receives the limit of five profiles', async () => {
    const repository = buildRepository();
    const service = buildService(repository);

    await service.add('collaborator-1', 'Developer');

    expect(repository.add).toHaveBeenCalledWith('collaborator-1', 'Developer', 5);
  });

  it('Given a new title, When the collaborator adds a profile, Then the created profile is returned', async () => {
    const service = buildService(buildRepository());

    const result = await service.add('collaborator-1', 'Developer');

    expect(result).toEqual({ id: 'profile-1', title: 'Developer' });
  });

  it('Given a user who is not a collaborator, When they add a profile, Then a ForbiddenException is raised', async () => {
    const repository = buildRepository();
    repository.add.mockResolvedValue({ kind: 'not_collaborator' });
    const service = buildService(repository);

    const result = service.add('user-1', 'Developer');

    await expect(result).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('Given five profiles already declared, When the collaborator adds one more, Then a ConflictException about the limit is raised', async () => {
    const repository = buildRepository();
    repository.add.mockResolvedValue({ kind: 'limit_reached' });
    const service = buildService(repository);

    const result = service.add('collaborator-1', 'Developer');

    await expect(result).rejects.toThrow('5 profils au maximum');
  });

  it('Given a title already declared, When the collaborator adds it again, Then a ConflictException is raised', async () => {
    const repository = buildRepository();
    repository.add.mockResolvedValue({ kind: 'duplicate' });
    const service = buildService(repository);

    const result = service.add('collaborator-1', 'Developer');

    await expect(result).rejects.toBeInstanceOf(ConflictException);
  });

  it('Given an existing profile, When the collaborator renames it, Then the renamed profile is returned', async () => {
    const service = buildService(buildRepository());

    const result = await service.rename('collaborator-1', 'profile-1', 'Designer');

    expect(result).toEqual({ id: 'profile-1', title: 'Designer' });
  });

  it('Given an unknown profile, When the collaborator renames it, Then a NotFoundException is raised', async () => {
    const repository = buildRepository();
    repository.rename.mockResolvedValue({ kind: 'not_found' });
    const service = buildService(repository);

    const result = service.rename('collaborator-1', 'profile-9', 'Designer');

    await expect(result).rejects.toBeInstanceOf(NotFoundException);
  });

  it('Given a title already declared, When the collaborator renames another profile to it, Then a ConflictException is raised', async () => {
    const repository = buildRepository();
    repository.rename.mockResolvedValue({ kind: 'duplicate' });
    const service = buildService(repository);

    const result = service.rename('collaborator-1', 'profile-1', 'Designer');

    await expect(result).rejects.toBeInstanceOf(ConflictException);
  });

  it('Given an existing profile, When the collaborator removes it, Then nothing is returned', async () => {
    const service = buildService(buildRepository());

    const result = await service.remove('collaborator-1', 'profile-1');

    expect(result).toBeUndefined();
  });

  it('Given an unknown profile, When the collaborator removes it, Then a NotFoundException is raised', async () => {
    const repository = buildRepository();
    repository.remove.mockResolvedValue(false);
    const service = buildService(repository);

    const result = service.remove('collaborator-1', 'profile-9');

    await expect(result).rejects.toBeInstanceOf(NotFoundException);
  });
});
