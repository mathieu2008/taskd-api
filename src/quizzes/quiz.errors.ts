import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';

export class QuizError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
  }
}
export const notFound = (what: string) => new QuizError(404, 'NOT_FOUND', `${what} introuvable`);
export const forbidden = (message = 'Accès non autorisé') => new QuizError(403, 'FORBIDDEN', message);
export const conflict = (code: string, message: string) => new QuizError(409, code, message);
export const invalid = (message: string) => new QuizError(400, 'INVALID_QUIZ', message);

@Catch(QuizError)
export class QuizErrorFilter implements ExceptionFilter {
  catch(error: QuizError, host: ArgumentsHost) {
    host.switchToHttp().getResponse().status(error.status)
      .json({ status: error.status, code: error.code, title: error.message });
  }
}
