import { Inject, Injectable } from "@nestjs/common";
import { Pool } from "pg";
import { PG_POOL } from "../database/database.module.js";

const SKILLS_JSON = `(SELECT coalesce(json_agg(json_build_object('id', s.id, 'name', s.name) ORDER BY s.name), '[]'::json)
                        FROM offer.task_skills ts JOIN offer.skills s ON s.id = ts.skill_id
                       WHERE ts.task_id = t.id)`;
const PLACES_LEFT = `(t.places_count - (SELECT count(*)::int FROM offer.applications a
                                          WHERE a.task_id = t.id AND a.status = 'selected'))`;

@Injectable()
export class OpenTasksRepository {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async listOpen(filters: { search?: string; skillIds: string[]; page: number; pageSize: number }) {
    const params: unknown[] = [];
    let where = `WHERE t.status IN ('published', 'selecting') AND t.deadline > now()
                   AND ${PLACES_LEFT} > 0`;

    if (filters.search) {
      params.push(`%${filters.search}%`);
      where += ` AND translate(lower(t.name || ' ' || t.description || ' ' || coalesce(
                   (SELECT string_agg(s.name, ' ') FROM offer.task_skills ts
                      JOIN offer.skills s ON s.id = ts.skill_id WHERE ts.task_id = t.id), '')),
                   'àâäéèêëîïôöùûüçñ', 'aaaeeeeiioouuucn') LIKE $${params.length}`;
    }
    if (filters.skillIds.length > 0) {
      params.push(filters.skillIds);
      where += ` AND EXISTS (SELECT 1 FROM offer.task_skills ts
                              WHERE ts.task_id = t.id AND ts.skill_id = ANY($${params.length}::uuid[]))`;
    }
    params.push(filters.pageSize, (filters.page - 1) * filters.pageSize);
    const limitIndex = params.length - 1;

    const { rows } = await this.pool.query(
      `SELECT t.id, t.name, t.description, t.deadline, t.min_budget, t.max_budget, t.required_level,
              o.currency, ${PLACES_LEFT} AS places_left, u.first_name, u.last_name,
              ${SKILLS_JSON} AS skills, count(*) OVER()::int AS total
         FROM offer.tasks t
         JOIN offer.offers o ON o.id = t.offer_id
         JOIN identity.users u ON u.id = o.delegator_id
         ${where}
        ORDER BY t.created_at DESC, t.id
        LIMIT $${limitIndex} OFFSET $${limitIndex + 1}`,
      params,
    );
    return {
      total: rows[0]?.total ?? 0,
      items: rows.map((r) => ({
        id: r.id as string, name: r.name as string, description: r.description as string,
        deadline: r.deadline as Date, requiredLevel: r.required_level as string,
        minBudget: Number(r.min_budget), maxBudget: Number(r.max_budget),
        currency: r.currency as string, placesLeft: r.places_left as number,
        delegatorName: `${r.first_name} ${r.last_name}`,
        skills: r.skills as { id: string; name: string }[],
      })),
    };
  }

  async findOpen(taskId: string, viewerId: string) {
    const { rows } = await this.pool.query(
      `SELECT t.id, t.name, t.description, t.deadline, t.min_budget, t.max_budget, t.required_level,
              o.currency, o.name AS offer_name, ${PLACES_LEFT} AS places_left,
              u.first_name, u.last_name, ${SKILLS_JSON} AS skills,
              (SELECT count(*)::int FROM offer.files f WHERE f.task_id = t.id) AS files_count,
              (SELECT count(*)::int FROM offer.questions q
                 JOIN offer.quizzes z ON z.id = q.quiz_id WHERE z.task_id = t.id) AS quiz_questions,
              EXISTS (SELECT 1 FROM offer.applications a
                       WHERE a.task_id = t.id AND a.collaborator_id = $2) AS already_applied
         FROM offer.tasks t
         JOIN offer.offers o ON o.id = t.offer_id
         JOIN identity.users u ON u.id = o.delegator_id
        WHERE t.id = $1 AND t.status IN ('published', 'selecting')`,
      [taskId, viewerId],
    );
    const r = rows[0];
    if (!r) return null;
    return {
      id: r.id as string, name: r.name as string, description: r.description as string,
      deadline: r.deadline as Date, requiredLevel: r.required_level as string,
      minBudget: Number(r.min_budget), maxBudget: Number(r.max_budget),
      currency: r.currency as string, offerName: r.offer_name as string,
      placesLeft: r.places_left as number,
      delegator: { name: `${r.first_name} ${r.last_name}`, rating: null, reviewsCount: 0 },
      skills: r.skills as { id: string; name: string }[],
      filesCount: r.files_count as number,
      quiz: r.quiz_questions > 0 ? { questionsCount: r.quiz_questions as number } : null,
      alreadyApplied: r.already_applied as boolean,
    };
  }
}