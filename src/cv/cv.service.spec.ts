import { describe, it, expect, vi } from 'vitest';
import type { CvRepository } from './cv.repository';
import { CvService } from './cv.service';
import type { UpsertCvDto } from './dto/upsert-cv.dto';

function buildDto(overrides: Record<string, unknown> = {}): UpsertCvDto {
  return {
    experiences: [{ name: 'API internship', startDate: '2020-01-01', endDate: '2021-01-01' }],
    skills: [{ skillId: 'skill-1' }, { skillId: 'skill-2' }],
    ...overrides,
  } as unknown as UpsertCvDto;
}

function buildRepository() {
  return {
    replace: vi.fn().mockResolvedValue({ id: 'cv-1' }),
    findByCollaborator: vi.fn().mockResolvedValue({ id: 'cv-1', function: 'Developer' }),
  };
}

function buildService(repository: ReturnType<typeof buildRepository>): CvService {
  return new CvService(repository as unknown as CvRepository);
}

describe('US-08 Create the CV', () => {
  it('Given an experience starting in the future, When the CV is saved, Then a future date error is raised', () => {
    const service = buildService(buildRepository());
    const dto = buildDto({ experiences: [{ name: 'Future job', startDate: '2999-01-01' }] });

    const action = () => service.replace('collaborator-1', dto);

    expect(action).toThrow('dans le futur');
  });

  it('Given an experience ending in the future, When the CV is saved, Then a future date error is raised', () => {
    const service = buildService(buildRepository());
    const dto = buildDto({ experiences: [{ name: 'Long job', startDate: '2020-01-01', endDate: '2999-01-01' }] });

    const action = () => service.replace('collaborator-1', dto);

    expect(action).toThrow('dans le futur');
  });

  it('Given an experience ending before it starts, When the CV is saved, Then an end before start error is raised', () => {
    const service = buildService(buildRepository());
    const dto = buildDto({ experiences: [{ name: 'Odd job', startDate: '2021-01-01', endDate: '2020-01-01' }] });

    const action = () => service.replace('collaborator-1', dto);

    expect(action).toThrow('antérieure');
  });

  it('Given the same skill listed twice, When the CV is saved, Then a duplicate skill error is raised', () => {
    const service = buildService(buildRepository());
    const dto = buildDto({ skills: [{ skillId: 'skill-1' }, { skillId: 'skill-1' }] });

    const action = () => service.replace('collaborator-1', dto);

    expect(action).toThrow('une fois');
  });

  it('Given an experience without end date, When the CV is saved, Then it is accepted as an ongoing job', () => {
    const service = buildService(buildRepository());
    const dto = buildDto({ experiences: [{ name: 'Current job', startDate: '2020-01-01' }] });

    const action = () => service.replace('collaborator-1', dto);

    expect(action).not.toThrow();
  });

  it('Given a valid CV, When it is saved, Then the repository receives the collaborator and the CV', async () => {
    const repository = buildRepository();
    const service = buildService(repository);
    const dto = buildDto();

    await service.replace('collaborator-1', dto);

    expect(repository.replace).toHaveBeenCalledWith('collaborator-1', dto);
  });

  it('Given a valid CV, When it is saved, Then the saved CV is returned', async () => {
    const service = buildService(buildRepository());
    const dto = buildDto();

    const result = await service.replace('collaborator-1', dto);

    expect(result).toEqual({ id: 'cv-1' });
  });

  it('Given a collaborator with a CV, When the CV is read, Then the repository is asked for this collaborator', async () => {
    const repository = buildRepository();
    const service = buildService(repository);

    await service.get('collaborator-1');

    expect(repository.findByCollaborator).toHaveBeenCalledWith('collaborator-1');
  });

  it('Given a collaborator with a CV, When the CV is read, Then the CV is returned', async () => {
    const service = buildService(buildRepository());

    const result = await service.get('collaborator-1');

    expect(result).toEqual({ id: 'cv-1', function: 'Developer' });
  });
});
