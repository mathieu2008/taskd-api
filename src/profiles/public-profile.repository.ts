import type { Pool } from 'pg';

export class PublicProfileRepository {
  constructor(private readonly pool: Pool) {}

  async isDelegator(userId: string): Promise<boolean> {
    const { rowCount } = await this.pool.query(
      'SELECT 1 FROM identity.delegators WHERE user_id = $1',
      [userId],
    );
    return (rowCount ?? 0) > 0;
  }

  async findCollaborator(userId: string) {
    const { rows } = await this.pool.query(
      `SELECT u.id, u.first_name, u.last_name, u.email, u.phone_number
         FROM identity.users u JOIN identity.collaborators c ON c.user_id = u.id
        WHERE u.id = $1`,
      [userId],
    );
    const r = rows[0];
    if (!r) return null;
    return {
      id: r.id as string, firstNames: r.first_name as string, lastName: r.last_name as string,
      email: r.email as string, phone: r.phone_number as string,
    };
  }

  async listJobProfiles(userId: string) {
    const { rows } = await this.pool.query(
      'SELECT title FROM identity.job_profiles WHERE collaborator_id = $1 ORDER BY rank ASC',
      [userId],
    );
    return rows.map((r) => r.title as string);
  }

  async findCv(userId: string) {
    const cv = await this.pool.query(
      'SELECT id, function, biography FROM identity.cvs WHERE collaborator_id = $1',
      [userId],
    );
    if (!cv.rows[0]) return null;
    const cvId = cv.rows[0].id as string;
    const experiences = await this.pool.query(
      `SELECT name, start_date, end_date, activity FROM identity.experiences
        WHERE cv_id = $1 ORDER BY start_date DESC`,
      [cvId],
    );
    const skills = await this.pool.query(
      `SELECT s.id, s.name, cs.function AS context
         FROM identity.cv_skills cs JOIN offer.skills s ON s.id = cs.skill_id
        WHERE cs.cv_id = $1 ORDER BY s.name`,
      [cvId],
    );
    return {
      jobFunction: cv.rows[0].function as string,
      biography: cv.rows[0].biography as string | null,
      experiences: experiences.rows.map((e) => ({
        name: e.name as string, startDate: e.start_date as Date,
        endDate: (e.end_date as Date | null) ?? null, activity: e.activity as string | null,
      })),
      skills: skills.rows as { id: string; name: string; context: string | null }[],
    };
  }

  // Lecture dans le schéma offer : à faire valider avec l'encadrant (CDC §8.2)
  async countCompletedTasks(userId: string): Promise<number> {
    const { rows } = await this.pool.query(
      `SELECT count(*)::int AS n FROM offer.applications a
         JOIN offer.tasks t ON t.id = a.task_id
        WHERE a.collaborator_id = $1 AND a.status = 'selected' AND t.status = 'closed'`,
      [userId],
    );
    return rows[0].n as number;
  }

  async hasAppliedToViewer(viewerId: string, collaboratorId: string): Promise<boolean> {
    const { rowCount } = await this.pool.query(
      `SELECT 1 FROM offer.applications a
         JOIN offer.tasks t ON t.id = a.task_id
         JOIN offer.offers o ON o.id = t.offer_id
        WHERE a.collaborator_id = $1 AND o.delegator_id = $2 LIMIT 1`,
      [collaboratorId, viewerId],
    );
    return (rowCount ?? 0) > 0;
  }

  async lastQuizScore(viewerId: string, collaboratorId: string, taskId: string) {
    const { rows } = await this.pool.query(
      `SELECT att.score FROM offer.quiz_attempts att
         JOIN offer.quizzes z ON z.id = att.quiz_id
         JOIN offer.tasks t ON t.id = z.task_id
         JOIN offer.offers o ON o.id = t.offer_id
        WHERE t.id = $1 AND att.collaborator_id = $2 AND o.delegator_id = $3
          AND att.submitted_at IS NOT NULL
        ORDER BY att.submitted_at DESC LIMIT 1`,
      [taskId, collaboratorId, viewerId],
    );
    return rows[0] ? Number(rows[0].score) : null;
  }
}