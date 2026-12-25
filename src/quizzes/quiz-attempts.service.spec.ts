/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QuizAttemptsService } from './quiz-attempts.service';

const questions = [{
  id: 'q1', statement: 'Question numéro un ?', seconds: 60,
  options: [{ id: 'good', title: 'A', isCorrect: true }, { id: 'bad', title: 'B', isCorrect: false }],
}];
const open = { id: 'a1', collaborator_id: 'u1', quiz_id: 'z1', shuffle: false, submitted_at: null, expired: false };
const done = { ...open, submitted_at: new Date(), score: '100' };
const task = { status: 'published', before_deadline: true, selected: 0, places_count: 1, delegator_id: 'boss' };

let repo: any;
let service: QuizAttemptsService;

beforeEach(() => {
  repo = {
    transaction: (work: any) => work({}),
    quizByTask: vi.fn().mockResolvedValue({ id: 'z1', duration_minutes: null }),
    task: vi.fn().mockResolvedValue(task),
    attempt: vi.fn().mockResolvedValue(open),
    attemptsOf: vi.fn().mockResolvedValue([]),
    questions: vi.fn().mockResolvedValue(questions),
    answers: vi.fn().mockResolvedValue([]),
    hasCompleteProfile: vi.fn().mockResolvedValue(true),
    application: vi.fn().mockResolvedValue(null),
    createAttempt: vi.fn().mockResolvedValue({ id: 'a1' }),
    addAnswer: vi.fn(),
    submit: vi.fn(),
    myQuizzes: vi.fn().mockResolvedValue([]),
  };
  service = new QuizAttemptsService(repo);
});

describe('US-23 — Take the quiz', () => {
  it('Given an eligible collaborator, When the quiz starts, Then the first question is returned', async () => {
    
    const result = await service.start('t1', 'u1');

    expect(result).toMatchObject({ status: 'in_progress', index: 1, total: 1 });
  });

  it('Given an attempt in progress, When it is read, Then no correct answer is exposed', async () => {
    
    const result = await service.state('a1', 'u1');

    expect(JSON.stringify(result)).not.toContain('isCorrect');
  });

  it('Given no quiz, When the collaborator starts, Then it fails with 404', async () => {
    repo.quizByTask.mockResolvedValue(null);

    const result = service.start('t1', 'u1');

    await expect(result).rejects.toMatchObject({ status: 404 });
  });

  it('Given the task owner, When starting, Then it fails with 403', async () => {
    
    const result = service.start('t1', 'boss');

    await expect(result).rejects.toMatchObject({ status: 403 });
  });

  it('Given an incomplete profile, When starting, Then it fails with 403', async () => {
    repo.hasCompleteProfile.mockResolvedValue(false);

    const result = service.start('t1', 'u1');

    await expect(result).rejects.toMatchObject({ status: 403 });
  });

  it('Given a closed task, When starting, Then it fails', async () => {
    repo.task.mockResolvedValue({ ...task, status: 'assigned' });

    const result = service.start('t1', 'u1');

    await expect(result).rejects.toMatchObject({ code: 'TASK_NOT_OPEN' });
  });

  it('Given an existing application, When starting, Then it fails', async () => {
    repo.application.mockResolvedValue({ status: 'sent', retake_invited_at: null });

    const result = service.start('t1', 'u1');

    await expect(result).rejects.toMatchObject({ code: 'ALREADY_TAKEN' });
  });

  it('Given an open attempt, When starting again, Then no new attempt is created', async () => {
    repo.attemptsOf.mockResolvedValue([{ id: 'a1', submitted_at: null, expired: false }]);

    await service.start('t1', 'u1');

    expect(repo.createAttempt).not.toHaveBeenCalled();
  });

  it('Given another user, When reading the attempt, Then it fails with 403', async () => {
    
    const result = service.state('a1', 'intrus');

    await expect(result).rejects.toMatchObject({ status: 403 });
  });

  it('Given the last question, When it is answered, Then the score is 100', async () => {
    repo.answers.mockResolvedValueOnce([]).mockResolvedValue([{ question_id: 'q1', option_id: 'good' }]);
    repo.attempt.mockResolvedValueOnce(open).mockResolvedValueOnce(open).mockResolvedValue(done);

    await service.answer('a1', 'u1', 'q1', 'good');

    expect(repo.submit).toHaveBeenCalledWith({}, open, 100);
  });

  it('Given a wrong question, When answering, Then it fails', async () => {
    
    const result = service.answer('a1', 'u1', 'autre', 'good');

    await expect(result).rejects.toMatchObject({ code: 'WRONG_QUESTION' });
  });

  it('Given an unknown option, When answering, Then it fails with 400', async () => {
   
    const result = service.answer('a1', 'u1', 'q1', 'autre');

    await expect(result).rejects.toMatchObject({ status: 400 });
  });

  it('Given an expired attempt, When answering, Then it fails', async () => {
    repo.attempt.mockResolvedValue({ ...open, expired: true });

    const result = service.answer('a1', 'u1', 'q1', 'good');

    await expect(result).rejects.toMatchObject({ code: 'TIME_OVER' });
  });

  it('Given a submitted attempt, When it is read, Then the score is returned', async () => {
    repo.attempt.mockResolvedValue(done);

    const result = await service.state('a1', 'u1');

    expect(result).toMatchObject({ status: 'submitted', score: 100 });
  });

  it('Given an expired attempt, When it is read, Then it is graded', async () => {
    repo.attempt.mockResolvedValueOnce({ ...open, expired: true })
      .mockResolvedValueOnce({ ...open, expired: true })
      .mockResolvedValue(done);

    await service.state('a1', 'u1');

    expect(repo.submit).toHaveBeenCalledTimes(1);
  });

  it('Given a collaborator, When listing tests, Then the list is returned', async () => {
    
    const result = await service.mine('u1');

    expect(result).toEqual([]);
  });
});
