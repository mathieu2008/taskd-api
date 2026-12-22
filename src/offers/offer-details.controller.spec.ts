import { describe, it, expect, vi } from 'vitest';
import type { ListCandidatesQuery } from './dto/list-candidates.query';
import { OfferDetailsController } from './offer-details.controller';
import { OfferDetailsService } from './offer-details.service';

const user = { sub: 'delegator-1' };

function buildService() {
  return {
    getOffer: vi.fn().mockResolvedValue({ id: 'offer-1' }),
    listCandidates: vi.fn().mockResolvedValue([{ id: 'application-1' }]),
  };
}

function buildController(service: ReturnType<typeof buildService>): OfferDetailsController {
  return new OfferDetailsController(service as unknown as OfferDetailsService);
}

describe('US-16 View an offer (controller)', () => {
  it('Given an offer identifier, When the delegator views it, Then the service receives the user and the offer', async () => {
    const service = buildService();
    const controller = buildController(service);

    await controller.getOffer('offer-1', user);

    expect(service.getOffer).toHaveBeenCalledWith('delegator-1', 'offer-1');
  });

  it('Given an offer identifier, When the delegator views it, Then the offer is returned', async () => {
    const controller = buildController(buildService());

    const result = await controller.getOffer('offer-1', user);

    expect(result).toEqual({ id: 'offer-1' });
  });
});

describe('US-16 List the candidates of a task (controller)', () => {
  it('Given no filter on rejected candidates, When the delegator lists the candidates, Then rejected ones are excluded', async () => {
    const service = buildService();
    const controller = buildController(service);
    const query = {} as unknown as ListCandidatesQuery;

    await controller.listCandidates('offer-1', 'task-1', query, user);

    expect(service.listCandidates).toHaveBeenCalledWith('delegator-1', 'offer-1', 'task-1', false);
  });

  it('Given the rejected filter enabled, When the delegator lists the candidates, Then rejected ones are included', async () => {
    const service = buildService();
    const controller = buildController(service);
    const query = { includeRejected: true } as unknown as ListCandidatesQuery;

    await controller.listCandidates('offer-1', 'task-1', query, user);

    expect(service.listCandidates).toHaveBeenCalledWith('delegator-1', 'offer-1', 'task-1', true);
  });

  it('Given a task with one candidate, When the delegator lists the candidates, Then the candidates are returned', async () => {
    const controller = buildController(buildService());
    const query = {} as unknown as ListCandidatesQuery;

    const result = await controller.listCandidates('offer-1', 'task-1', query, user);

    expect(result).toEqual([{ id: 'application-1' }]);
  });
});
