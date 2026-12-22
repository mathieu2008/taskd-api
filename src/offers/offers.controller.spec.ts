import { describe, it, expect, vi } from 'vitest';
import type { CreateOfferDto } from './dto/create-offer.dto';
import type { ListOffersQuery } from './dto/list-offers.query';
import { OffersController } from './offers.controller';
import { OffersService } from './offers.service';

const user = { sub: 'delegator-1' };

function buildService() {
  return {
    create: vi.fn().mockResolvedValue({ id: 'offer-1' }),
    listMine: vi.fn().mockResolvedValue({ items: [], page: 1, pageSize: 5, total: 0 }),
  };
}

function buildController(service: ReturnType<typeof buildService>): OffersController {
  return new OffersController(service as unknown as OffersService);
}

describe('US-10 Create an offer (controller)', () => {
  it('Given an offer to create, When the delegator submits it, Then the service receives the user and the offer', async () => {
    const service = buildService();
    const controller = buildController(service);
    const dto = { name: 'Website redesign' } as unknown as CreateOfferDto;

    await controller.create(dto, user);

    expect(service.create).toHaveBeenCalledWith('delegator-1', dto);
  });

  it('Given an offer to create, When the delegator submits it, Then the created offer is returned', async () => {
    const controller = buildController(buildService());
    const dto = { name: 'Website redesign' } as unknown as CreateOfferDto;

    const result = await controller.create(dto, user);

    expect(result).toEqual({ id: 'offer-1' });
  });
});

describe('US-15 List my offers (controller)', () => {
  it('Given a query, When the delegator lists their offers, Then the service receives the user and the query', async () => {
    const service = buildService();
    const controller = buildController(service);
    const query = { q: 'logo', page: 2 } as unknown as ListOffersQuery;

    await controller.listMine(query, user);

    expect(service.listMine).toHaveBeenCalledWith('delegator-1', query);
  });

  it('Given a query, When the delegator lists their offers, Then the page of offers is returned', async () => {
    const controller = buildController(buildService());
    const query = {} as unknown as ListOffersQuery;

    const result = await controller.listMine(query, user);

    expect(result).toEqual({ items: [], page: 1, pageSize: 5, total: 0 });
  });
});
