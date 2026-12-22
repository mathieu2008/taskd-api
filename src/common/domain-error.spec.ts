import { describe, it, expect } from 'vitest';
import {
  AlreadyAppliedError, DomainError, NotDelegatorError, TaskNameTakenError,
  TooManyTasksError, UnknownSkillError, ValidationFailedError,
} from './domain-error';

describe('TECH-03 Domain errors', () => {
  it('Given a domain error built with a code and a message, When it is read, Then it exposes the code', () => {
    const error = new DomainError('SOME_CODE', 'Some message');

    const result = error.code;

    expect(result).toBe('SOME_CODE');
  });

  it('Given a domain error built with a code and a message, When it is read, Then it exposes the message', () => {
    const error = new DomainError('SOME_CODE', 'Some message');

    const result = error.message;

    expect(result).toBe('Some message');
  });

  it('Given a domain error built without extensions, When it is read, Then the extensions are empty', () => {
    const error = new DomainError('SOME_CODE', 'Some message');

    const result = error.extensions;

    expect(result).toEqual({});
  });

  it('Given a domain error, When it is checked, Then it is a standard Error', () => {
    const error = new DomainError('SOME_CODE', 'Some message');

    const result = error instanceof Error;

    expect(result).toBe(true);
  });

  it('Given a specific domain error, When its name is read, Then it is the name of its class', () => {
    const error = new AlreadyAppliedError();

    const result = error.name;

    expect(result).toBe('AlreadyAppliedError');
  });

  it('Given a validation error with one field, When its extensions are read, Then they list the fields', () => {
    const error = new ValidationFailedError([{ field: 'email', messages: ['must be valid'] }]);

    const result = error.extensions;

    expect(result).toEqual({ errors: [{ field: 'email', messages: ['must be valid'] }] });
  });

  it('Given a user who is not a delegator, When the error is created, Then its code is NOT_DELEGATOR', () => {
    const error = new NotDelegatorError();

    const result = error.code;

    expect(result).toBe('NOT_DELEGATOR');
  });

  it('Given an offer with ten tasks, When the too many tasks error is created, Then its code is TOO_MANY_TASKS', () => {
    const error = new TooManyTasksError();

    const result = error.code;

    expect(result).toBe('TOO_MANY_TASKS');
  });

  it('Given a task name already used in the offer, When the error is created, Then its code is TASK_NAME_TAKEN', () => {
    const error = new TaskNameTakenError();

    const result = error.code;

    expect(result).toBe('TASK_NAME_TAKEN');
  });

  it('Given a skill outside the catalog, When the error is created, Then its code is UNKNOWN_SKILL', () => {
    const error = new UnknownSkillError();

    const result = error.code;

    expect(result).toBe('UNKNOWN_SKILL');
  });

  it('Given a second application to the same task, When the error is created, Then its code is ALREADY_APPLIED', () => {
    const error = new AlreadyAppliedError();

    const result = error.code;

    expect(result).toBe('ALREADY_APPLIED');
  });

  it('Given a specific domain error, When it is checked, Then it is also a DomainError', () => {
    const error = new AlreadyAppliedError();

    const result = error instanceof DomainError;

    expect(result).toBe(true);
  });
});
