import { Inject, Injectable } from "@nestjs/common";
import { Pool } from "pg";
import { PG_POOL } from "../database/database.module";
import { NotDelegatorError } from "../common/domain-error";
import { isPgError } from '../common/pg-error';

export type Offer = {
  id: string; name: string; minBudget: number; maxBudget: number;
  currency: string; description: string | null; delegatorId: string; createdAt: Date;
};

@Injectable()
export class OffersRepository {
  async listByDelegator(
    delegatorId: string,
    filters: { search?: string; status?: string; page: number; pageSize: number },
  ) {
    const params: unknown[] = [delegatorId];
    let where = "WHERE o.delegator_id = $1";

    if (filters.search) {
      params.push(`%${filters.search}%`);
      // translate() retire les accents : pas besoin d'extension PostgreSQL
      where += ` AND translate(lower(o.name || ' ' || coalesce(o.description, '')),
                   'àâäéèêëîïôöùûüçñ', 'aaaeeeeiioouuucn') LIKE $${params.length}`;
    }
    params.push(filters.status ?? null);
    const statusIndex = params.length;
    params.push(filters.pageSize, (filters.page - 1) * filters.pageSize);

    const { rows } = await this.pool.query(
      `SELECT *, count(*) OVER()::int AS total
         FROM (
           SELECT s.*,
                  CASE WHEN s.tasks_count > 0 AND s.ended_count = s.tasks_count THEN 'finished'
                       WHEN s.started_count > 0 THEN 'in_progress'
                       ELSE 'waiting' END AS status
             FROM (
               SELECT o.id, o.name, o.description, o.min_budget, o.max_budget, o.currency, o.created_at,
                      count(t.id)::int AS tasks_count,
                      count(t.id) FILTER (WHERE t.status IN
                        ('assigned','in_progress','delivered','validated','closed','disputed'))::int AS started_count,
                      count(t.id) FILTER (WHERE t.status IN ('closed','cancelled'))::int AS ended_count,
                      min(t.deadline) FILTER (WHERE t.status NOT IN ('closed','cancelled')) AS next_deadline,
                      (SELECT count(*)::int FROM offer.applications a
                         JOIN offer.tasks x ON x.id = a.task_id
                        WHERE x.offer_id = o.id) AS applications_count
                 FROM offer.offers o
                 LEFT JOIN offer.tasks t ON t.offer_id = o.id
                 ${where}
                GROUP BY o.id
             ) s
         ) f
        WHERE $${statusIndex}::text IS NULL OR f.status = $${statusIndex}::text
        ORDER BY f.created_at DESC, f.id
        LIMIT $${statusIndex + 1} OFFSET $${statusIndex + 2}`,
      params,
    );

    return {
      total: rows[0]?.total ?? 0,
      items: rows.map((r) => ({
        id: r.id, name: r.name, description: r.description,
        minBudget: Number(r.min_budget), maxBudget: Number(r.max_budget),
        currency: r.currency, createdAt: r.created_at,
        status: r.status as string, tasksCount: r.tasks_count,
        applicationsCount: r.applications_count, nextDeadline: r.next_deadline,
      })),
    };
  }
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async create(input: {
    name: string; minBudget: number; maxBudget: number;
    description?: string; delegatorId: string;
  }): Promise<Offer> {
    try {
      const { rows } = await this.pool.query(
        `INSERT INTO offer.offers (name, min_budget, max_budget, description, delegator_id)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, name, min_budget, max_budget, currency, description, delegator_id, created_at`,
        [input.name, input.minBudget, input.maxBudget, input.description ?? null, input.delegatorId],
      );
      const r = rows[0];
      return {
        id: r.id, name: r.name,
        minBudget: Number(r.min_budget), maxBudget: Number(r.max_budget),
        currency: r.currency, description: r.description,
        delegatorId: r.delegator_id, createdAt: r.created_at,
      };
    // offers.repository.ts
} catch (error) {
  if (isPgError(error, "23503")) throw new NotDelegatorError(); // clé étrangère
  throw error;
}
  }
}