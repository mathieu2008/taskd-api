import { describe, it, expect, vi } from 'vitest';
import { CvController } from './cv.controller';
import type { CvService } from './cv.service';
import type { UpsertCvDto } from './dto/upsert-cv.dto';

const request = { user: { sub: 'user-1' } };

function buildService() {
  return {
    replace: vi.fn().mockResolvedValue({ id: 'cv-1' }),
    get: vi.fn().mockResolvedValue({ id: 'cv-1', function: 'Developer' }),
  };
}

function buildController(service: ReturnType<typeof buildService>): CvController {
  return new CvController(service as unknown as CvService);
}

describe('US-08 Create the CV (controller)', () => {
  it('Given a CV to save, When the collaborator submits it, Then the service receives the user and the CV', async () => {
    const service = buildService();
    const controller = buildController(service);
    const dto = { experiences: [], skills: [] } as unknown as UpsertCvDto;

    await controller.replace(dto, request);

    expect(service.replace).toHaveBeenCalledWith('user-1', dto);
  });

  it('Given a CV to save, When the collaborator submits it, Then the saved CV is returned', async () => {
    const controller = buildController(buildService());
    const dto = { experiences: [], skills: [] } as unknown as UpsertCvDto;

    const result = await controller.replace(dto, request);

    expect(result).toEqual({ id: 'cv-1' });
  });

  it('Given a collaborator, When they read their CV, Then the service receives the user', async () => {
    const service = buildService();
    const controller = buildController(service);

    await controller.get(request);

    expect(service.get).toHaveBeenCalledWith('user-1');
  });

  it('Given a collaborator, When they read their CV, Then the CV is returned', async () => {
    const controller = buildController(buildService());

    const result = await controller.get(request);

    expect(result).toEqual({ id: 'cv-1', function: 'Developer' });
  });
});
