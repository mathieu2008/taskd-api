import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';
import type { Request, Response } from 'express';
import { DomainError } from './domain-error';

const statusByCode: Record<string, number> = {
  // Identity
  VALIDATION_FAILED: 400,
  NOT_AUTHENTICATED: 401,
  INVALID_CREDENTIALS: 401,
  ACCOUNT_SUSPENDED: 403,
  EMAIL_ALREADY_USED: 409,
  ACCOUNT_LOCKED: 429,
  // Offers, tasks and applications
  INVALID_BUDGET: 400,
  NOT_DELEGATOR: 403,
  OFFER_NOT_FOUND: 404,
  NOT_OFFER_OWNER: 403,
  TOO_MANY_TASKS: 409,
  TASK_NAME_TAKEN: 409,
  INVALID_DEADLINE: 400,
  UNKNOWN_SKILL: 400,
  TASK_NOT_FOUND: 404,
  TASK_NOT_OPEN: 409,
  NOT_COLLABORATOR: 403,
  PROFILE_INCOMPLETE: 403,
  CANNOT_APPLY_TO_OWN_TASK: 403,
  ALREADY_APPLIED: 409,
  APPLICATION_NOT_FOUND: 404,
  APPLICATION_ALREADY_DECIDED: 409,
  INVALID_AMOUNT: 400,
  NO_PLACES_LEFT: 409,
  APPLICATION_NOT_SELECTED: 409,
  ALREADY_RESPONDED: 409,
  SELECTION_EXPIRED: 409,
  CANNOT_WITHDRAW: 409,
};

/** Turns every business error into the same "problem details" (RFC 9457) answer. */
@Catch(DomainError)
export class DomainErrorFilter implements ExceptionFilter {
  catch(error: DomainError, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const response = http.getResponse<Response>();
    const request = http.getRequest<Request>();
    const status = statusByCode[error.code] ?? 500;

    response.status(status).json({
      type: `https://taskd.example/errors/${error.code.toLowerCase().replaceAll('_', '-')}`,
      title: error.message,
      code: error.code,
      status,
      instance: request.path,
      correlationId: request.headers['x-correlation-id'],
      ...error.extensions,
    });
  }
}
