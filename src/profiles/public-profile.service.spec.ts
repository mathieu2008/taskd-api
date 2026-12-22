import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { describe, it, expect, vi } from 'vitest';
import type { PublicProfileRepository } from './public-profile.repository';
import { PublicProfileService } from './public-profile.service';

function buildRepository() {
  return {
    isDelegator: vi.fn().mockResolvedValue(true),
    findCollaborator: vi.fn().mockResolvedValue({
      id: 'collaborator-1',
      firstNames: 'Ada',
      lastName: 'Lovelace',
      email: 'ada@example.com',
      phone: '+22901020304',
    }),
    listJobProfiles: vi.fn().mockResolvedValue(['Developer', 'Designer']),
    findCv: vi.fn().mockResolvedValue({ id: 'cv-1' }),
    countCompletedTasks: vi.fn().mockResolvedValue(3),
    hasAppliedToViewer: vi.fn().mockResolvedValue(false),
    lastQuizScore: vi.fn().mockResolvedValue(80),
  };
}

function buildService(repository: ReturnType<typeof buildRepository>): PublicProfileService {
  return new PublicProfileService(repository as unknown as PublicProfileRepository);
}

describe('US-09 View a public profile', () => {
  it('Given a viewer who is not a delegator, When they view another profile, Then a ForbiddenException is raised', async () => {
    const repository = buildRepository();
    repository.isDelegator.mockResolvedValue(false);
    const service = buildService(repository);

    const result = service.get('viewer-1', 'collaborator-1');

    await expect(result).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('Given an unknown collaborator, When a delegator views the profile, Then a NotFoundException is raised', async () => {
    const repository = buildRepository();
    repository.findCollaborator.mockResolvedValue(null);
    const service = buildService(repository);

    const result = service.get('viewer-1', 'collaborator-9');

    await expect(result).rejects.toBeInstanceOf(NotFoundException);
  });

  it('Given a collaborator viewing their own profile, When the profile is read, Then the delegator check is skipped', async () => {
    const repository = buildRepository();
    const service = buildService(repository);

    await service.get('collaborator-1', 'collaborator-1');

    expect(repository.isDelegator).not.toHaveBeenCalled();
  });

  it('Given a collaborator with two profiles, When a delegator views it, Then the title is the first profile', async () => {
    const service = buildService(buildRepository());

    const result = await service.get('viewer-1', 'collaborator-1');

    expect(result.title).toBe('Developer');
  });

  it('Given a collaborator with two profiles, When a delegator views it, Then all the job profiles are listed', async () => {
    const service = buildService(buildRepository());

    const result = await service.get('viewer-1', 'collaborator-1');

    expect(result.jobProfiles).toEqual(['Developer', 'Designer']);
  });

  it('Given a collaborator without any job profile, When a delegator views it, Then the title is null', async () => {
    const repository = buildRepository();
    repository.listJobProfiles.mockResolvedValue([]);
    const service = buildService(repository);

    const result = await service.get('viewer-1', 'collaborator-1');

    expect(result.title).toBeNull();
  });

  it('Given a collaborator with three completed tasks, When a delegator views it, Then the count is returned', async () => {
    const service = buildService(buildRepository());

    const result = await service.get('viewer-1', 'collaborator-1');

    expect(result.completedTasksCount).toBe(3);
  });

  it('Given a collaborator without reviews yet, When a delegator views it, Then the rating is null', async () => {
    const service = buildService(buildRepository());

    const result = await service.get('viewer-1', 'collaborator-1');

    expect(result.rating).toBeNull();
  });

  it('Given a delegator who received no application from the collaborator, When they view it, Then the contact is hidden', async () => {
    const service = buildService(buildRepository());

    const result = await service.get('viewer-1', 'collaborator-1');

    expect(result.contact).toBeNull();
  });

  it('Given a delegator who received an application from the collaborator, When they view it, Then the contact is visible', async () => {
    const repository = buildRepository();
    repository.hasAppliedToViewer.mockResolvedValue(true);
    const service = buildService(repository);

    const result = await service.get('viewer-1', 'collaborator-1');

    expect(result.contact).toEqual({ email: 'ada@example.com', phone: '+22901020304' });
  });

  it('Given a collaborator viewing their own profile, When the profile is read, Then the contact is visible', async () => {
    const service = buildService(buildRepository());

    const result = await service.get('collaborator-1', 'collaborator-1');

    expect(result.contact).toEqual({ email: 'ada@example.com', phone: '+22901020304' });
  });

  it('Given a task identifier, When a delegator views the profile, Then the last quiz score for this task is returned', async () => {
    const service = buildService(buildRepository());

    const result = await service.get('viewer-1', 'collaborator-1', 'task-1');

    expect(result.quizScore).toBe(80);
  });

  it('Given a task identifier, When a delegator views the profile, Then the score is looked up for this viewer, collaborator and task', async () => {
    const repository = buildRepository();
    const service = buildService(repository);

    await service.get('viewer-1', 'collaborator-1', 'task-1');

    expect(repository.lastQuizScore).toHaveBeenCalledWith('viewer-1', 'collaborator-1', 'task-1');
  });

  it('Given no task identifier, When a delegator views the profile, Then the quiz score is null', async () => {
    const service = buildService(buildRepository());

    const result = await service.get('viewer-1', 'collaborator-1');

    expect(result.quizScore).toBeNull();
  });

  it('Given a task identifier, When a collaborator views their own profile, Then the quiz score is null', async () => {
    const service = buildService(buildRepository());

    const result = await service.get('collaborator-1', 'collaborator-1', 'task-1');

    expect(result.quizScore).toBeNull();
  });
});
