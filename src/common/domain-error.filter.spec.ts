import { ArgumentsHost } from '@nestjs/common';
import { describe, it, expect, vi } from 'vitest';
import {
  AlreadyAppliedError, DomainError, InvalidBudgetError, NotOfferOwnerError, OfferNotFoundError,
  ValidationFailedError,
} from './domain-error';
import { DomainErrorFilter } from './domain-error.filter';

function buildHost(path = '/api/v1/offers', headers: Record<string, string> = {}) {
  const json = vi.fn();
  const response = { status: vi.fn().mockReturnValue({ json }) };
  const host = {
    switchToHttp: () => ({ getResponse: () => response, getRequest: () => ({ path, headers }) }),
  } as unknown as ArgumentsHost;
  return { host, response, json };
}

describe('TECH-03 Translate domain errors into HTTP responses', () => {
  it('Given an invalid budget error, When the filter handles it, Then the status is 400', () => {
    const { host, response } = buildHost();
    const filter = new DomainErrorFilter();

    filter.catch(new InvalidBudgetError(), host);

    expect(response.status).toHaveBeenCalledWith(400);
  });

  it('Given a not authenticated error, When the filter handles it, Then the status is 401', () => {
    const { host, response } = buildHost();
    const filter = new DomainErrorFilter();

    filter.catch(new DomainError('NOT_AUTHENTICATED', 'Please sign in'), host);

    expect(response.status).toHaveBeenCalledWith(401);
  });

  it('Given a not offer owner error, When the filter handles it, Then the status is 403', () => {
    const { host, response } = buildHost();
    const filter = new DomainErrorFilter();

    filter.catch(new NotOfferOwnerError(), host);

    expect(response.status).toHaveBeenCalledWith(403);
  });

  it('Given an offer not found error, When the filter handles it, Then the status is 404', () => {
    const { host, response } = buildHost();
    const filter = new DomainErrorFilter();

    filter.catch(new OfferNotFoundError(), host);

    expect(response.status).toHaveBeenCalledWith(404);
  });

  it('Given an already applied error, When the filter handles it, Then the status is 409', () => {
    const { host, response } = buildHost();
    const filter = new DomainErrorFilter();

    filter.catch(new AlreadyAppliedError(), host);

    expect(response.status).toHaveBeenCalledWith(409);
  });

  it('Given an account locked error, When the filter handles it, Then the status is 429', () => {
    const { host, response } = buildHost();
    const filter = new DomainErrorFilter();

    filter.catch(new DomainError('ACCOUNT_LOCKED', 'Too many attempts'), host);

    expect(response.status).toHaveBeenCalledWith(429);
  });

  it('Given an error code that is not mapped, When the filter handles it, Then the status falls back to 500', () => {
    const { host, response } = buildHost();
    const filter = new DomainErrorFilter();

    filter.catch(new DomainError('UNMAPPED_CODE', 'Something happened'), host);

    expect(response.status).toHaveBeenCalledWith(500);
  });

  it('Given an already applied error on a request, When the filter handles it, Then the body is a problem details document', () => {
    const { host, json } = buildHost('/api/v1/tasks/task-1/applications');
    const filter = new DomainErrorFilter();
    const error = new AlreadyAppliedError();

    filter.catch(error, host);

    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'https://taskd.example/errors/already-applied',
        title: error.message,
        code: 'ALREADY_APPLIED',
        status: 409,
        instance: '/api/v1/tasks/task-1/applications',
      }),
    );
  });

  it('Given a request carrying a correlation identifier, When the filter handles an error, Then the identifier is returned', () => {
    const { host, json } = buildHost('/api/v1/offers', { 'x-correlation-id': 'abc-123' });
    const filter = new DomainErrorFilter();

    filter.catch(new InvalidBudgetError(), host);

    expect(json).toHaveBeenCalledWith(expect.objectContaining({ correlationId: 'abc-123' }));
  });

  it('Given a validation error with field details, When the filter handles it, Then the fields are added to the body', () => {
    const { host, json } = buildHost();
    const filter = new DomainErrorFilter();
    const error = new ValidationFailedError([{ field: 'email', messages: ['must be valid'] }]);

    filter.catch(error, host);

    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ errors: [{ field: 'email', messages: ['must be valid'] }] }),
    );
  });

  it('Given a domain error, When the filter handles it, Then no technical detail is exposed in the body', () => {
    const { host, json } = buildHost();
    const filter = new DomainErrorFilter();

    filter.catch(new InvalidBudgetError(), host);

    expect(json).toHaveBeenCalledWith(expect.not.objectContaining({ stack: expect.anything() }));
  });
});
