import { describe, it, expect, vi } from 'vitest';
import {
  AlreadyRespondedError, ApplicationAlreadyDecidedError, ApplicationNotFoundError,
  CannotApplyToOwnTaskError, CannotWithdrawError, InvalidAmountError, NoPlacesLeftError,
  NotCollaboratorError, NotOfferOwnerError, NotSelectedError, ProfileIncompleteError,
  SelectionExpiredError, TaskNotFoundError, TaskNotOpenError,
} from '../common/domain-error';
import { ApplicationsRepository } from './applications.repository';
import { ApplicationsService, isResponseOverdue } from './applications.service';

type Mock = ReturnType<typeof vi.fn>;
type Store = Record<string, Mock>;

const HOUR = 3_600_000;

function resolved(value: unknown): Mock {
  return vi.fn().mockResolvedValue(value);
}

function buildTask(overrides: Record<string, unknown> = {}) {
  return {
    status: 'published',
    deadline: new Date(Date.now() + 24 * HOUR),
    delegatorId: 'delegator-1',
    minBudget: 50_000,
    maxBudget: 150_000,
    placesCount: 1,
    ...overrides,
  };
}

function buildApplication(overrides: Record<string, unknown> = {}) {
  return {
    status: 'selected',
    respondedAt: null,
    decidedAt: new Date(Date.now() - HOUR),
    ...overrides,
  };
}

function buildStore(overrides: Store = {}): Store {
  return {
    findTask: resolved(buildTask()),
    findApplicantProfile: resolved({ isCollaborator: true, hasJobProfile: true, hasCv: true }),
    insert: resolved({ id: 'application-1' }),
    findApplicationStatus: resolved('sent'),
    findApplication: resolved(buildApplication()),
    countSelected: resolved(0),
    markRejected: resolved({ id: 'rejected-record' }),
    markSelected: resolved({ id: 'selected-record' }),
    markExpired: resolved(undefined),
    markDeclined: resolved({ id: 'declined-record' }),
    markAccepted: resolved({ id: 'accepted-record' }),
    markWithdrawn: resolved({ id: 'withdrawn-record' }),
    setTaskStatus: resolved(undefined),
    ...overrides,
  };
}

function buildService(store: Store): ApplicationsService {
  const repository = {
    inTransaction: (work: (transactionStore: Store) => Promise<unknown>) => work(store),
  };
  return new ApplicationsService(repository as unknown as ApplicationsRepository);
}

describe('US-22 Apply to a task', () => {
  it('Given an unknown task, When the collaborator applies, Then a TaskNotFoundError is raised', async () => {
    const store = buildStore({ findTask: resolved(null) });
    const service = buildService(store);

    const result = service.apply('task-1', 'collaborator-1');

    await expect(result).rejects.toBeInstanceOf(TaskNotFoundError);
  });

  it('Given a draft task, When the collaborator applies, Then a TaskNotOpenError is raised', async () => {
    const store = buildStore({ findTask: resolved(buildTask({ status: 'draft' })) });
    const service = buildService(store);

    const result = service.apply('task-1', 'collaborator-1');

    await expect(result).rejects.toBeInstanceOf(TaskNotOpenError);
  });

  it('Given a task whose deadline has passed, When the collaborator applies, Then a TaskNotOpenError is raised', async () => {
    const store = buildStore({ findTask: resolved(buildTask({ deadline: new Date(Date.now() - HOUR) })) });
    const service = buildService(store);

    const result = service.apply('task-1', 'collaborator-1');

    await expect(result).rejects.toBeInstanceOf(TaskNotOpenError);
  });

  it('Given the delegator of the task, When they apply to it, Then a CannotApplyToOwnTaskError is raised', async () => {
    const store = buildStore();
    const service = buildService(store);

    const result = service.apply('task-1', 'delegator-1');

    await expect(result).rejects.toBeInstanceOf(CannotApplyToOwnTaskError);
  });

  it('Given a user who is not a collaborator, When they apply, Then a NotCollaboratorError is raised', async () => {
    const profile = { isCollaborator: false, hasJobProfile: false, hasCv: false };
    const store = buildStore({ findApplicantProfile: resolved(profile) });
    const service = buildService(store);

    const result = service.apply('task-1', 'collaborator-1');

    await expect(result).rejects.toBeInstanceOf(NotCollaboratorError);
  });

  it('Given a collaborator without a CV, When they apply, Then a ProfileIncompleteError is raised', async () => {
    const profile = { isCollaborator: true, hasJobProfile: true, hasCv: false };
    const store = buildStore({ findApplicantProfile: resolved(profile) });
    const service = buildService(store);

    const result = service.apply('task-1', 'collaborator-1');

    await expect(result).rejects.toBeInstanceOf(ProfileIncompleteError);
  });

  it('Given a valid collaborator and an open task, When they apply, Then the application is stored with their message', async () => {
    const store = buildStore();
    const service = buildService(store);

    await service.apply('task-1', 'collaborator-1', 'Available on Monday');

    expect(store.insert).toHaveBeenCalledWith('task-1', 'collaborator-1', 'Available on Monday');
  });

  it('Given a valid collaborator and an open task, When they apply, Then the stored application is returned', async () => {
    const store = buildStore();
    const service = buildService(store);

    const result = await service.apply('task-1', 'collaborator-1');

    expect(result).toEqual({ id: 'application-1' });
  });
});

describe('US-17 Accept or reject an application', () => {
  it('Given a task of another delegator, When a delegator decides, Then a NotOfferOwnerError is raised', async () => {
    const store = buildStore();
    const service = buildService(store);

    const result = service.decide('task-1', 'collaborator-1', 'other-delegator', { status: 'rejected' });

    await expect(result).rejects.toBeInstanceOf(NotOfferOwnerError);
  });

  it('Given an unknown task, When the delegator decides, Then a TaskNotFoundError is raised', async () => {
    const store = buildStore({ findTask: resolved(null) });
    const service = buildService(store);

    const result = service.decide('task-1', 'collaborator-1', 'delegator-1', { status: 'rejected' });

    await expect(result).rejects.toBeInstanceOf(TaskNotFoundError);
  });

  it('Given no application, When the delegator decides, Then an ApplicationNotFoundError is raised', async () => {
    const store = buildStore({ findApplicationStatus: resolved(null) });
    const service = buildService(store);

    const result = service.decide('task-1', 'collaborator-1', 'delegator-1', { status: 'rejected' });

    await expect(result).rejects.toBeInstanceOf(ApplicationNotFoundError);
  });

  it('Given an application already decided, When the delegator decides again, Then an ApplicationAlreadyDecidedError is raised', async () => {
    const store = buildStore({ findApplicationStatus: resolved('rejected') });
    const service = buildService(store);

    const result = service.decide('task-1', 'collaborator-1', 'delegator-1', { status: 'selected', agreedAmount: 100_000 });

    await expect(result).rejects.toBeInstanceOf(ApplicationAlreadyDecidedError);
  });

  it('Given a pending application, When the delegator rejects it with a reason, Then the reason is stored', async () => {
    const store = buildStore();
    const service = buildService(store);

    await service.decide('task-1', 'collaborator-1', 'delegator-1', { status: 'rejected', rejectionReason: 'Profile too junior' });

    expect(store.markRejected).toHaveBeenCalledWith('task-1', 'collaborator-1', 'Profile too junior');
  });

  it('Given a pending application, When the delegator selects it without an amount, Then an InvalidAmountError is raised', async () => {
    const store = buildStore();
    const service = buildService(store);

    const result = service.decide('task-1', 'collaborator-1', 'delegator-1', { status: 'selected' });

    await expect(result).rejects.toBeInstanceOf(InvalidAmountError);
  });

  it('Given an amount below the task budget, When the delegator selects the application, Then an InvalidAmountError is raised', async () => {
    const store = buildStore();
    const service = buildService(store);

    const result = service.decide('task-1', 'collaborator-1', 'delegator-1', { status: 'selected', agreedAmount: 49_999 });

    await expect(result).rejects.toBeInstanceOf(InvalidAmountError);
  });

  it('Given an amount above the task budget, When the delegator selects the application, Then an InvalidAmountError is raised', async () => {
    const store = buildStore();
    const service = buildService(store);

    const result = service.decide('task-1', 'collaborator-1', 'delegator-1', { status: 'selected', agreedAmount: 150_001 });

    await expect(result).rejects.toBeInstanceOf(InvalidAmountError);
  });

  it('Given an amount equal to the minimum budget, When the delegator selects the application, Then the selection is stored', async () => {
    const store = buildStore();
    const service = buildService(store);

    await service.decide('task-1', 'collaborator-1', 'delegator-1', { status: 'selected', agreedAmount: 50_000 });

    expect(store.markSelected).toHaveBeenCalledWith('task-1', 'collaborator-1', 50_000);
  });

  it('Given a task with all places taken, When the delegator selects another application, Then a NoPlacesLeftError is raised', async () => {
    const store = buildStore({ countSelected: resolved(1) });
    const service = buildService(store);

    const result = service.decide('task-1', 'collaborator-1', 'delegator-1', { status: 'selected', agreedAmount: 100_000 });

    await expect(result).rejects.toBeInstanceOf(NoPlacesLeftError);
  });

  it('Given the last free place, When the delegator selects an application, Then the task becomes assigned', async () => {
    const store = buildStore();
    const service = buildService(store);

    await service.decide('task-1', 'collaborator-1', 'delegator-1', { status: 'selected', agreedAmount: 100_000 });

    expect(store.setTaskStatus).toHaveBeenCalledWith('task-1', 'assigned');
  });

  it('Given a task with two places and none taken, When the delegator selects an application, Then the task stays in selection', async () => {
    const store = buildStore({ findTask: resolved(buildTask({ placesCount: 2 })) });
    const service = buildService(store);

    await service.decide('task-1', 'collaborator-1', 'delegator-1', { status: 'selected', agreedAmount: 100_000 });

    expect(store.setTaskStatus).toHaveBeenCalledWith('task-1', 'selecting');
  });
});

describe('US-18 Respond to a selection', () => {
  it('Given an unknown task, When the collaborator responds, Then a TaskNotFoundError is raised', async () => {
    const store = buildStore({ findTask: resolved(null) });
    const service = buildService(store);

    const result = service.respond('task-1', 'collaborator-1', 'accepted');

    await expect(result).rejects.toBeInstanceOf(TaskNotFoundError);
  });

  it('Given no application, When the collaborator responds, Then an ApplicationNotFoundError is raised', async () => {
    const store = buildStore({ findApplication: resolved(null) });
    const service = buildService(store);

    const result = service.respond('task-1', 'collaborator-1', 'accepted');

    await expect(result).rejects.toBeInstanceOf(ApplicationNotFoundError);
  });

  it('Given an application that is not selected, When the collaborator responds, Then a NotSelectedError is raised', async () => {
    const store = buildStore({ findApplication: resolved(buildApplication({ status: 'sent' })) });
    const service = buildService(store);

    const result = service.respond('task-1', 'collaborator-1', 'accepted');

    await expect(result).rejects.toBeInstanceOf(NotSelectedError);
  });

  it('Given a selection already answered, When the collaborator responds again, Then an AlreadyRespondedError is raised', async () => {
    const store = buildStore({ findApplication: resolved(buildApplication({ respondedAt: new Date() })) });
    const service = buildService(store);

    const result = service.respond('task-1', 'collaborator-1', 'accepted');

    await expect(result).rejects.toBeInstanceOf(AlreadyRespondedError);
  });

  it('Given a selection older than 48 hours, When the collaborator responds, Then a SelectionExpiredError is raised', async () => {
    const store = buildStore({ findApplication: resolved(buildApplication({ decidedAt: new Date(Date.now() - 49 * HOUR) })) });
    const service = buildService(store);

    const result = service.respond('task-1', 'collaborator-1', 'accepted');

    await expect(result).rejects.toBeInstanceOf(SelectionExpiredError);
  });

  it('Given a selection older than 48 hours, When the collaborator responds, Then the application is marked as expired', async () => {
    const store = buildStore({ findApplication: resolved(buildApplication({ decidedAt: new Date(Date.now() - 49 * HOUR) })) });
    const service = buildService(store);

    await service.respond('task-1', 'collaborator-1', 'accepted').catch(() => undefined);

    expect(store.markExpired).toHaveBeenCalledWith('task-1', 'collaborator-1');
  });

  it('Given an expired selection on an assigned task, When the collaborator responds, Then the task goes back to selection', async () => {
    const store = buildStore({
      findTask: resolved(buildTask({ status: 'assigned' })),
      findApplication: resolved(buildApplication({ decidedAt: new Date(Date.now() - 49 * HOUR) })),
    });
    const service = buildService(store);

    await service.respond('task-1', 'collaborator-1', 'accepted').catch(() => undefined);

    expect(store.setTaskStatus).toHaveBeenCalledWith('task-1', 'selecting');
  });

  it('Given a recent selection, When the collaborator accepts, Then the accepted application is returned', async () => {
    const store = buildStore();
    const service = buildService(store);

    const result = await service.respond('task-1', 'collaborator-1', 'accepted');

    expect(result).toEqual({ id: 'accepted-record' });
  });

  it('Given a recent selection, When the collaborator declines, Then the declined application is returned', async () => {
    const store = buildStore();
    const service = buildService(store);

    const result = await service.respond('task-1', 'collaborator-1', 'declined');

    expect(result).toEqual({ id: 'declined-record' });
  });

  it('Given an assigned task, When the selected collaborator declines, Then the task goes back to selection', async () => {
    const store = buildStore({ findTask: resolved(buildTask({ status: 'assigned' })) });
    const service = buildService(store);

    await service.respond('task-1', 'collaborator-1', 'declined');

    expect(store.setTaskStatus).toHaveBeenCalledWith('task-1', 'selecting');
  });
});

describe('US-22 Withdraw an application', () => {
  it('Given no application, When the collaborator withdraws, Then an ApplicationNotFoundError is raised', async () => {
    const store = buildStore({ findApplication: resolved(null) });
    const service = buildService(store);

    const result = service.withdraw('task-1', 'collaborator-1');

    await expect(result).rejects.toBeInstanceOf(ApplicationNotFoundError);
  });

  it('Given an application already selected, When the collaborator withdraws, Then a CannotWithdrawError is raised', async () => {
    const store = buildStore({ findApplication: resolved(buildApplication({ status: 'selected' })) });
    const service = buildService(store);

    const result = service.withdraw('task-1', 'collaborator-1');

    await expect(result).rejects.toBeInstanceOf(CannotWithdrawError);
  });

  it('Given an application only sent, When the collaborator withdraws, Then the withdrawn application is returned', async () => {
    const store = buildStore({ findApplication: resolved(buildApplication({ status: 'sent' })) });
    const service = buildService(store);

    const result = await service.withdraw('task-1', 'collaborator-1');

    expect(result).toEqual({ id: 'withdrawn-record' });
  });
});

describe('US-18 Response delay of 48 hours', () => {
  const now = new Date('2026-12-13T12:00:00Z');

  it('Given no decision date, When the delay is checked, Then the response is not overdue', () => {
    const decidedAt = null;

    const result = isResponseOverdue(decidedAt, now);

    expect(result).toBe(false);
  });

  it('Given a decision 47 hours ago, When the delay is checked, Then the response is not overdue', () => {
    const decidedAt = new Date(now.getTime() - 47 * HOUR);

    const result = isResponseOverdue(decidedAt, now);

    expect(result).toBe(false);
  });

  it('Given a decision exactly 48 hours ago, When the delay is checked, Then the response is not overdue', () => {
    const decidedAt = new Date(now.getTime() - 48 * HOUR);

    const result = isResponseOverdue(decidedAt, now);

    expect(result).toBe(false);
  });

  it('Given a decision 49 hours ago, When the delay is checked, Then the response is overdue', () => {
    const decidedAt = new Date(now.getTime() - 49 * HOUR);

    const result = isResponseOverdue(decidedAt, now);

    expect(result).toBe(true);
  });
});
