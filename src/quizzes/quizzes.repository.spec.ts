/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, expect, it, vi } from 'vitest';
import { QuizzesRepository } from './quizzes.repository';

const row = { id: 'x', statement: 's', duration_seconds: 60, option_id: 'o', title: 't', is_correct: true };

function build() {
  const query = vi.fn().mockResolvedValue({ rows: [row], rowCount: 1 });
  const release = vi.fn();
  const pool: any = { query, connect: vi.fn().mockResolvedValue({ query, release }) };
  return { repo: new QuizzesRepository(pool), pool, query, release };
}

describe('US-23 — Quiz storage', () => {
  it('Given a successful work, When in a transaction, Then it is committed', async () => {
    const { repo, query } = build();

    await repo.transaction(async () => 1);

    expect(query).toHaveBeenCalledWith('COMMIT');
  });

  it('Given a failing work, When in a transaction, Then it is rolled back', async () => {
    const { repo, query } = build();

    await repo.transaction(async () => { throw new Error('boom'); }).catch(() => undefined);

    expect(query).toHaveBeenCalledWith('ROLLBACK');
  });

  it('Given option rows, When questions are read, Then they are grouped', async () => {
    const { repo, pool } = build();

    const result = await repo.questions(pool, 'z1');

    expect(result).toHaveLength(1);
  });

  it('Given every other query, When run, Then each reaches the database', async () => {
    const { repo, pool, query } = build();
    const dto = { questions: [{ statement: 's', options: [{ title: 't', isCorrect: true }] }] };
    const attempt = { id: 'a', collaborator_id: 'u', task_id: 't' };

    await Promise.all([
      repo.task(pool, 't'), repo.task(pool, 't', true), repo.quizByTask(pool, 't'),
      repo.hasAttempts(pool, 'z'), repo.hasApplications(pool, 't'), repo.deleteQuiz(pool, 't'),
      repo.insertQuiz(pool, 't', 'n', dto), repo.publishDraft(pool, 't'),
      repo.attempt(pool, 'a'), repo.attempt(pool, 'a', true), repo.attemptsOf(pool, 'u', 'z'),
      repo.expiredAttemptIds(), repo.createAttempt(pool, 'u', 'z', 1, 60),
      repo.answers(pool, 'a'), repo.addAnswer(pool, 'a', 'q', 'o'), repo.submit(pool, attempt, 100),
      repo.application(pool, 'u', 't'), repo.hasCompleteProfile(pool, 'u'),
      repo.invite('t', 'u'), repo.myQuizzes('u'),
    ]);

    expect(query.mock.calls.length).toBeGreaterThanOrEqual(20);
  });
});
