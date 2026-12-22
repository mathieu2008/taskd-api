import { INestApplication, ValidationError, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { describe, it, expect, vi } from 'vitest';
import { ValidationFailedError } from './domain-error';
import { DomainErrorFilter } from './domain-error.filter';
import { configureApp } from './configure-app';

type ExceptionFactory = (errors: ValidationError[]) => ValidationFailedError;

function buildApp() {
  return {
    get: vi.fn().mockReturnValue({}),
    setGlobalPrefix: vi.fn(),
    use: vi.fn(),
    useGlobalPipes: vi.fn(),
    useGlobalFilters: vi.fn(),
  };
}

function configure(app: ReturnType<typeof buildApp>): void {
  configureApp(app as unknown as INestApplication);
}

function readExceptionFactory(app: ReturnType<typeof buildApp>): ExceptionFactory {
  const pipe = app.useGlobalPipes.mock.calls[0]?.[0] as unknown as { exceptionFactory: ExceptionFactory };
  return pipe.exceptionFactory;
}

describe('TECH-06 Shared application setup', () => {
  it('Given an application, When it is configured, Then routes get the api/v1 prefix except health', () => {
    const app = buildApp();

    configure(app);

    expect(app.setGlobalPrefix).toHaveBeenCalledWith('api/v1', { exclude: ['health'] });
  });

  it('Given an application, When it is configured, Then the security headers and the cookie parser are installed', () => {
    const app = buildApp();

    configure(app);

    expect(app.use).toHaveBeenCalledTimes(2);
  });

  it('Given an application, When it is configured, Then a validation pipe is installed globally', () => {
    const app = buildApp();

    configure(app);

    expect(app.useGlobalPipes).toHaveBeenCalledWith(expect.any(ValidationPipe));
  });

  it('Given an application, When it is configured, Then the domain error filter is installed globally', () => {
    const app = buildApp();

    configure(app);

    expect(app.useGlobalFilters).toHaveBeenCalledWith(expect.any(DomainErrorFilter));
  });

  it('Given a validation failure, When the pipe builds the error, Then it is a ValidationFailedError', () => {
    const app = buildApp();
    configure(app);
    const exceptionFactory = readExceptionFactory(app);

    const result = exceptionFactory([{ property: 'email', constraints: { isEmail: 'email must be valid' } }]);

    expect(result).toBeInstanceOf(ValidationFailedError);
  });

  it('Given a field with a constraint, When the pipe builds the error, Then the field and its messages are listed', () => {
    const app = buildApp();
    configure(app);
    const exceptionFactory = readExceptionFactory(app);

    const result = exceptionFactory([{ property: 'email', constraints: { isEmail: 'email must be valid' } }]);

    expect(result.extensions).toEqual({ errors: [{ field: 'email', messages: ['email must be valid'] }] });
  });

  it('Given a field without constraint details, When the pipe builds the error, Then its messages are empty', () => {
    const app = buildApp();
    configure(app);
    const exceptionFactory = readExceptionFactory(app);

    const result = exceptionFactory([{ property: 'name' }]);

    expect(result.extensions).toEqual({ errors: [{ field: 'name', messages: [] }] });
  });
});
