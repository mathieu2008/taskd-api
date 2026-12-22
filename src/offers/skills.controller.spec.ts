import { describe, it, expect, vi } from 'vitest';
import { SkillsController } from './skills.controller';
import { SkillsService } from './skills.service';

function buildService() {
  return { list: vi.fn().mockResolvedValue([{ id: 'skill-1', name: 'PostgreSQL' }]) };
}

function buildController(service: ReturnType<typeof buildService>): SkillsController {
  return new SkillsController(service as unknown as SkillsService);
}

describe('US-13 List the skills catalog (controller)', () => {
  it('Given a catalog with one skill, When the skills are requested, Then the skills are returned', async () => {
    const controller = buildController(buildService());

    const result = await controller.list();

    expect(result).toEqual([{ id: 'skill-1', name: 'PostgreSQL' }]);
  });

  it('Given a catalog, When the skills are requested, Then the service is called once', async () => {
    const service = buildService();
    const controller = buildController(service);

    await controller.list();

    expect(service.list).toHaveBeenCalledTimes(1);
  });
});
