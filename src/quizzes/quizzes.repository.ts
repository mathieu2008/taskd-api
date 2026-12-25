/* eslint-disable @typescript-eslint/no-explicit-any */
import { Inject, Injectable } from '@nestjs/common';
import { Pool, PoolClient } from 'pg';
import { PG_POOL } from './quiz.deps';
import { SaveQuizDto } from './quiz.dto';

export type Db = Pool | PoolClient;
export type Question = {
  id: string; statement: string; seconds: number;
  options: { id: string; title: string; isCorrect: boolean }[];
};

@Injectable()
export class QuizzesRepository {
  constructor(@Inject(PG_POOL) readonly pool: Pool) {}

  async transaction<T>(work: (db: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await work(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  private async one(db: Db, sql: string, params: unknown[]): Promise<any> {
    return (await db.query(sql, params)).rows[0] ?? null;
  }

  task(db: Db, taskId: string, lock = false) {
    return this.one(db, `
      SELECT t.id, t.name, t.status, t.deadline > now() AS before_deadline, t.places_count,
             o.delegator_id,
             (SELECT count(*)::int FROM offer.applications a
               WHERE a.task_id = t.id AND a.status = 'selected') AS selected
      FROM offer.tasks t JOIN offer.offers o ON o.id = t.offer_id
      WHERE t.id = $1 ${lock ? 'FOR UPDATE OF t' : ''}`, [taskId]);
  }

  quizByTask(db: Db, taskId: string) {
    return this.one(db, 'SELECT * FROM offer.quizzes WHERE task_id = $1', [taskId]);
  }

  async questions(db: Db, quizId: string): Promise<Question[]> {
    const { rows } = await db.query(`
      SELECT q.id, q.statement, q.duration_seconds, o.id AS option_id, o.title, o.is_correct
      FROM offer.questions q JOIN offer.options o ON o.question_id = q.id
      WHERE q.quiz_id = $1 ORDER BY q.position, o.position`, [quizId]);
    const byId = new Map<string, Question>();
    for (const r of rows) {
      const question: Question = byId.get(r.id) ??
        { id: r.id, statement: r.statement, seconds: r.duration_seconds, options: [] };
      question.options.push({ id: r.option_id, title: r.title, isCorrect: r.is_correct });
      byId.set(r.id, question);
    }
    return [...byId.values()];
  }

  async hasAttempts(db: Db, quizId: string) {
    return !!(await this.one(db, 'SELECT 1 FROM offer.quiz_attempts WHERE quiz_id = $1 LIMIT 1', [quizId]));
  }

  async hasApplications(db: Db, taskId: string) {
    return !!(await this.one(db, 'SELECT 1 FROM offer.applications WHERE task_id = $1 LIMIT 1', [taskId]));
  }

  async deleteQuiz(db: Db, taskId: string) {
    await db.query('DELETE FROM offer.quizzes WHERE task_id = $1', [taskId]);
  }

  async insertQuiz(db: Db, taskId: string, title: string, dto: SaveQuizDto) {
    const quiz = await this.one(db, `
      INSERT INTO offer.quizzes (title, task_id, duration_minutes, shuffle)
      VALUES ($1, $2, $3, $4) RETURNING id`,
      [title, taskId, dto.durationMinutes ?? null, dto.shuffle ?? false]);
    for (const [i, q] of dto.questions.entries()) {
      const question = await this.one(db, `
        INSERT INTO offer.questions (statement, quiz_id, position)
        VALUES ($1, $2, $3) RETURNING id`, [q.statement.trim(), quiz.id, i + 1]);
      for (const [j, o] of q.options.entries()) {
        await db.query(`
          INSERT INTO offer.options (title, is_correct, question_id, position)
          VALUES ($1, $2, $3, $4)`, [o.title.trim(), o.isCorrect, question.id, j + 1]);
      }
    }
  }

  async publishDraft(db: Db, taskId: string) {
    await db.query(`
      UPDATE offer.tasks SET status = 'published'
      WHERE id = $1 AND status = 'draft' AND deadline > now()
        AND EXISTS (SELECT 1 FROM offer.task_skills WHERE task_id = $1)`, [taskId]);
  }

  attempt(db: Db, attemptId: string, lock = false) {
    return this.one(db, `
      SELECT a.*, a.expires_at <= now() AS expired, q.task_id, q.shuffle
      FROM offer.quiz_attempts a JOIN offer.quizzes q ON q.id = a.quiz_id
      WHERE a.id = $1 ${lock ? 'FOR UPDATE OF a' : ''}`, [attemptId]);
  }

  async attemptsOf(db: Db, userId: string, quizId: string) {
    return (await db.query(`
      SELECT id, submitted_at, expires_at <= now() AS expired FROM offer.quiz_attempts
      WHERE collaborator_id = $1 AND quiz_id = $2 ORDER BY attempt_number`, [userId, quizId])).rows;
  }

  async expiredAttemptIds(): Promise<string[]> {
    const { rows } = await this.pool.query(
      'SELECT id FROM offer.quiz_attempts WHERE submitted_at IS NULL AND expires_at <= now() LIMIT 100');
    return rows.map((r) => r.id);
  }

  createAttempt(db: Db, userId: string, quizId: string, num: number, seconds: number, message?: string) {
    return this.one(db, `
      INSERT INTO offer.quiz_attempts (collaborator_id, quiz_id, attempt_number, expires_at, motivation_message)
      VALUES ($1, $2, $3, now() + make_interval(secs => $4), $5) RETURNING id`,
      [userId, quizId, num, seconds, message ?? null]);
  }

  async answers(db: Db, attemptId: string): Promise<{ question_id: string; option_id: string }[]> {
    return (await db.query(
      'SELECT question_id, option_id FROM offer.attempt_answers WHERE quiz_attempt_id = $1', [attemptId])).rows;
  }

  async addAnswer(db: Db, attemptId: string, questionId: string, optionId: string) {
    await db.query(`
      INSERT INTO offer.attempt_answers (quiz_attempt_id, question_id, option_id)
      VALUES ($1, $2, $3)`, [attemptId, questionId, optionId]);
  }

  async submit(db: Db, attempt: any, score: number) {
    await db.query(`
      UPDATE offer.quiz_attempts SET score = $2, submitted_at = LEAST(now(), expires_at)
      WHERE id = $1`, [attempt.id, score]);
    await db.query(`
      INSERT INTO offer.applications (collaborator_id, task_id, motivation_message)
      SELECT $1, id, $3 FROM offer.tasks WHERE id = $2 AND status NOT IN ('cancelled', 'closed')
      ON CONFLICT (collaborator_id, task_id) DO NOTHING`,
      [attempt.collaborator_id, attempt.task_id, attempt.motivation_message]);
  }

  application(db: Db, userId: string, taskId: string) {
    return this.one(db, `
      SELECT status, retake_invited_at FROM offer.applications
      WHERE collaborator_id = $1 AND task_id = $2`, [userId, taskId]);
  }

  async hasCompleteProfile(db: Db, userId: string) {
    return !!(await this.one(db, `
      SELECT 1 FROM identity.collaborators c
      WHERE c.user_id = $1
        AND EXISTS (SELECT 1 FROM identity.cvs WHERE collaborator_id = $1)
        AND EXISTS (SELECT 1 FROM identity.job_profiles WHERE collaborator_id = $1)`, [userId]));
  }

  async invite(taskId: string, userId: string): Promise<boolean> {
    const result = await this.pool.query(`
      UPDATE offer.applications SET retake_invited_at = now()
      WHERE task_id = $1 AND collaborator_id = $2 AND status = 'sent' AND retake_invited_at IS NULL
        AND (SELECT count(*) FROM offer.quiz_attempts a JOIN offer.quizzes q ON q.id = a.quiz_id
             WHERE q.task_id = $1 AND a.collaborator_id = $2 AND a.submitted_at IS NOT NULL) = 1`,
      [taskId, userId]);
    return result.rowCount === 1;
  }

  async myQuizzes(userId: string) {
    return (await this.pool.query(`
      SELECT a.id AS "attemptId", t.id AS "taskId", t.name AS task, o.name AS offer,
             COALESCE(a.submitted_at, a.started_at) AS date, a.score::int AS score,
             CASE WHEN a.submitted_at IS NULL THEN 'in_progress' ELSE 'done' END AS status
      FROM offer.quiz_attempts a
      JOIN offer.quizzes q ON q.id = a.quiz_id
      JOIN offer.tasks t ON t.id = q.task_id
      JOIN offer.offers o ON o.id = t.offer_id
      WHERE a.collaborator_id = $1
      UNION ALL
      SELECT NULL, t.id, t.name, o.name, ap.retake_invited_at, NULL,
             CASE WHEN ap.status = 'sent' AND t.status IN ('published', 'selecting')
                   AND t.deadline > now() THEN 'to_take' ELSE 'expired' END
      FROM offer.applications ap
      JOIN offer.tasks t ON t.id = ap.task_id
      JOIN offer.offers o ON o.id = t.offer_id
      WHERE ap.collaborator_id = $1 AND ap.retake_invited_at IS NOT NULL
        AND (SELECT count(*) FROM offer.quiz_attempts a JOIN offer.quizzes q ON q.id = a.quiz_id
             WHERE q.task_id = t.id AND a.collaborator_id = $1) = 1
      ORDER BY 5 DESC`, [userId])).rows;
  }
}
