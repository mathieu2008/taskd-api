/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QuizzesService } from './quizzes.service';

const dto = {
  questions: [{ statement: 'Question numéro un ?', options: [{ title: 'A', isCorrect: true }, { title: 'B', isCorrect: false }] }],
};
let repo: any;
let service: QuizzesService;

beforeEach(() => {
  repo = {
    pool: {},
    transaction: (work: any) => work({}),
    task: vi.fn().mockResolvedValue({ delegator_id: 'boss', name: 'Tâche' }),
    quizByTask: vi.fn().mockResolvedValue({ id: 'z1', duration_minutes: null, shuffle: false }),
    questions: vi.fn().mockResolvedValue([]),
    hasAttempts: vi.fn().mockResolvedValue(false),
    hasApplications: vi.fn().mockResolvedValue(false),
    deleteQuiz: vi.fn(),
    insertQuiz: vi.fn(),
    publishDraft: vi.fn(),
    invite: vi.fn().mockResolvedValue(true),
  };
  service = new QuizzesService(repo);
});

describe('US-14 — Create a quiz', () => {
  it('Given the owner, When the quiz is saved, Then it is stored', async () => {
    
    await service.save('t1', 'boss', dto);

    expect(repo.insertQuiz).toHaveBeenCalled();
  });

  it('Given two correct options, When saving, Then it fails with 400', async () => {
    
    const bad = { questions: [{ statement: 'x', options: [{ title: 'A', isCorrect: true }, { title: 'B', isCorrect: true }] }] };
    const result = service.save('t1', 'boss', bad);

    await expect(result).rejects.toMatchObject({ status: 400 });
  });

  it('Given applications, When saving, Then it fails', async () => {
    repo.hasApplications.mockResolvedValue(true);

    const result = service.save('t1', 'boss', dto);

    await expect(result).rejects.toMatchObject({ code: 'HAS_APPLICATIONS' });
  });

  it('Given a started quiz, When deleting, Then it fails', async () => {
    repo.hasAttempts.mockResolvedValue(true);

    const result = service.remove('t1', 'boss');

    await expect(result).rejects.toMatchObject({ code: 'QUIZ_LOCKED' });
  });

  it('Given an unused quiz, When deleting, Then it is removed', async () => {
    
    await service.remove('t1', 'boss');

    expect(repo.deleteQuiz).toHaveBeenCalled();
  });

  it('Given another user, When reading the quiz, Then it fails with 403', async () => {
   
    const result = service.get('t1', 'intrus');

    await expect(result).rejects.toMatchObject({ status: 403 });
  });

  it('Given an unknown task, When reading, Then it fails with 404', async () => {
    repo.task.mockResolvedValue(null);

    const result = service.get('t1', 'boss');

    await expect(result).rejects.toMatchObject({ status: 404 });
  });

  it('Given a task with a quiz, When applying directly, Then it fails', async () => {
   
    const result = service.assertNoQuiz('t1');

    await expect(result).rejects.toMatchObject({ code: 'QUIZ_REQUIRED' });
  });
});

describe('US-17 — Retake invitation', () => {
  it('Given an eligible candidate, When inviting, Then the invitation is recorded', async () => {
    
    await service.invite('t1', 'u1', 'boss');

    expect(repo.invite).toHaveBeenCalledWith('t1', 'u1');
  });

  it('Given a refused invitation, When inviting, Then it fails', async () => {
    repo.invite.mockResolvedValue(false);

    const result = service.invite('t1', 'u1', 'boss');

    await expect(result).rejects.toMatchObject({ code: 'INVITATION_REFUSED' });
  });
});
