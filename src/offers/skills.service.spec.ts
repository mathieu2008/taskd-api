import { describe, it, expect, vi } from 'vitest';
import { SkillsRepository } from './skills.repository';
import { SkillsService } from './skills.service';

function buildRepository() {
  return { listAll: vi.fn().mockResolvedValue([{ id: 'skill-1', name: 'PostgreSQL' }]) };
}

function buildService(repository: ReturnType<typeof buildRepository>): SkillsService {
  return new SkillsService(repository as unknown as SkillsRepository);
}

describe('US-13 List the skills catalog', () => {
  it('Given a catalog with one skill, When the skills are listed, Then the skill is returned', async () => {
    const service = buildService(buildRepository());

    const result = await service.list();

    expect(result).toEqual([{ id: 'skill-1', name: 'PostgreSQL' }]);
  });

  it('Given a catalog, When the skills are listed, Then the repository is queried once', async () => {
    const repository = buildRepository();
    const service = buildService(repository);

    await service.list();

    expect(repository.listAll).toHaveBeenCalledTimes(1);
  });
});
