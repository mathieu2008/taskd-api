import { Inject, Injectable } from "@nestjs/common";
import { Pool } from "pg";
import { PG_POOL } from "../database/database.module.js";

@Injectable()
export class OfferDetailsRepository {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async findOffer(offerId: string) {
    const { rows } = await this.pool.query(
      `SELECT id, name, description, min_budget, max_budget, currency, delegator_id, created_at
         FROM offer.offers WHERE id = $1`,
      [offerId],
    );
    const r = rows[0];
    if (!r) return null;
    return {
      id: r.id as string, name: r.name as string, description: r.description as string | null,
      minBudget: Number(r.min_budget), maxBudget: Number(r.max_budget),
      currency: r.currency as string, delegatorId: r.delegator_id as string,
      createdAt: r.created_at as Date,
    };
  }

  async listTasks(offerId: string) {
    const { rows } = await this.pool.query(
      `SELECT t.id, t.name, t.description, t.deadline, t.status, t.min_budget, t.max_budget,
              t.required_level, t.places_count,
              (SELECT count(*)::int FROM offer.applications a WHERE a.task_id = t.id) AS applications_count,
              (SELECT count(*)::int FROM offer.applications a
                WHERE a.task_id = t.id AND a.status = 'selected') AS selected_count,
              (SELECT coalesce(json_agg(json_build_object('id', s.id, 'name', s.name) ORDER BY s.name), '[]'::json)
                 FROM offer.task_skills ts JOIN offer.skills s ON s.id = ts.skill_id
                WHERE ts.task_id = t.id) AS skills
         FROM offer.tasks t WHERE t.offer_id = $1 ORDER BY t.created_at ASC`,
      [offerId],
    );
    return rows.map((r) => ({
      id: r.id as string, name: r.name as string, description: r.description as string,
      deadline: r.deadline as Date, status: r.status as string,
      minBudget: Number(r.min_budget), maxBudget: Number(r.max_budget),
      requiredLevel: r.required_level as string, placesCount: r.places_count as number,
      applicationsCount: r.applications_count as number, selectedCount: r.selected_count as number,
      skills: r.skills as { id: string; name: string }[],
    }));
  }

  async listCandidates(taskId: string, includeRejected: boolean) {
    const { rows } = await this.pool.query(
      `SELECT a.collaborator_id, a.status, a.motivation_message, a.applied_at, a.agreed_amount,
              u.first_name, u.last_name,
              (SELECT p.title FROM identity.job_profiles p
                WHERE p.collaborator_id = a.collaborator_id ORDER BY p.rank ASC LIMIT 1) AS title,
              qa.score
         FROM offer.applications a
         JOIN identity.users u ON u.id = a.collaborator_id
         LEFT JOIN LATERAL (
           SELECT att.score FROM offer.quiz_attempts att
             JOIN offer.quizzes z ON z.id = att.quiz_id
            WHERE z.task_id = a.task_id AND att.collaborator_id = a.collaborator_id
              AND att.submitted_at IS NOT NULL
            ORDER BY att.submitted_at DESC LIMIT 1
         ) qa ON true
        WHERE a.task_id = $1 AND a.status <> 'withdrawn'
          AND ($2::boolean OR a.status <> 'rejected')
        ORDER BY qa.score DESC NULLS LAST, a.applied_at ASC`,
      [taskId, includeRejected],
    );
    return rows.map((r) => ({
      collaboratorId: r.collaborator_id as string,
      firstNames: r.first_name as string, lastName: r.last_name as string,
      title: r.title as string | null,
      status: r.status as string,
      motivationMessage: r.motivation_message as string | null,
      appliedAt: r.applied_at as Date,
      agreedAmount: r.agreed_amount === null ? null : Number(r.agreed_amount),
      quizScore: r.score === null ? null : Number(r.score),
    }));
  }
}