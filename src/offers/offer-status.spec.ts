import { describe, it, expect } from 'vitest';
import { deriveOfferStatus } from './offer-status';

describe('US-15 Offer status derived from its tasks', () => {
  it('Given an offer without any task, When its status is derived, Then it is waiting', () => {
    const taskStatuses: string[] = [];

    const result = deriveOfferStatus(taskStatuses);

    expect(result).toBe('waiting');
  });

  it('Given tasks that are only draft or published, When the status is derived, Then it is waiting', () => {
    const taskStatuses = ['draft', 'published'];

    const result = deriveOfferStatus(taskStatuses);

    expect(result).toBe('waiting');
  });

  it('Given a task being selected, When the status is derived, Then it is still waiting', () => {
    const taskStatuses = ['selecting'];

    const result = deriveOfferStatus(taskStatuses);

    expect(result).toBe('waiting');
  });

  it('Given one assigned task, When the status is derived, Then it is in progress', () => {
    const taskStatuses = ['assigned', 'published'];

    const result = deriveOfferStatus(taskStatuses);

    expect(result).toBe('in_progress');
  });

  it('Given one delivered task, When the status is derived, Then it is in progress', () => {
    const taskStatuses = ['delivered', 'draft'];

    const result = deriveOfferStatus(taskStatuses);

    expect(result).toBe('in_progress');
  });

  it('Given one disputed task, When the status is derived, Then it is in progress', () => {
    const taskStatuses = ['disputed'];

    const result = deriveOfferStatus(taskStatuses);

    expect(result).toBe('in_progress');
  });

  it('Given one closed task and one published task, When the status is derived, Then it is in progress', () => {
    const taskStatuses = ['closed', 'published'];

    const result = deriveOfferStatus(taskStatuses);

    expect(result).toBe('in_progress');
  });

  it('Given only closed tasks, When the status is derived, Then it is finished', () => {
    const taskStatuses = ['closed', 'closed'];

    const result = deriveOfferStatus(taskStatuses);

    expect(result).toBe('finished');
  });

  it('Given only cancelled tasks, When the status is derived, Then it is finished', () => {
    const taskStatuses = ['cancelled', 'cancelled'];

    const result = deriveOfferStatus(taskStatuses);

    expect(result).toBe('finished');
  });

  it('Given closed and cancelled tasks, When the status is derived, Then it is finished', () => {
    const taskStatuses = ['closed', 'cancelled'];

    const result = deriveOfferStatus(taskStatuses);

    expect(result).toBe('finished');
  });
});
