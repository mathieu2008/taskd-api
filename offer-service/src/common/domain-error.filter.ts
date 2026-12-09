import { ArgumentsHost, Catch, ExceptionFilter } from "@nestjs/common";
import { DomainError } from './domain-error.js';

const statusByCode: Record<string, number> = {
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

@Catch(DomainError)
export class DomainErrorFilter implements ExceptionFilter {
  catch(error: DomainError, host: ArgumentsHost) {
    const http = host.switchToHttp();
    const status = statusByCode[error.code] ?? 400;
    http.getResponse().status(status).json({
      type: error.code,
      title: error.message,
      status,
      instance: http.getRequest().url,
    });
  }
}
