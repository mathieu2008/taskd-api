import { Inject, Injectable } from "@nestjs/common";
import { Pool } from "pg";
import { PG_POOL } from '../database/database.module';
import {
  NotOfferOwnerError, OfferNotFoundError, TaskNameTakenError,
  TooManyTasksError, UnknownSkillError,
} from    '../common/domain-error.js';
import { isPgError } from '../common/pg-error';

export type NewTask = {
  offerId: string; delegatorId: string; name: string; description: string;
  deadline: string; minBudget: number; maxBudget: number; requiredLevel: string;
  placesCount: number; skillIds: string[]; status: "draft" | "published";
};

@Injectable()
export class TasksRepository {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async create(input: NewTask) {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");

      // Verrouille l'offre : deux créations simultanées ne dépassent pas 10 tâches
      const offer = await client.query(
        "SELECT delegator_id FROM offer.offers WHERE id = $1 FOR UPDATE",
        [input.offerId],
      );
      if (offer.rowCount === 0) throw new OfferNotFoundError();
      if (offer.rows[0].delegator_id !== input.delegatorId) throw new NotOfferOwnerError();

      const count = await client.query(
        "SELECT count(*)::int AS n FROM offer.tasks WHERE offer_id = $1",
        [input.offerId],
      );
      if (count.rows[0].n >= 10) throw new TooManyTasksError();

      const { rows } = await client.query(
        `INSERT INTO offer.tasks
           (name, description, deadline, status, min_budget, max_budget,
            required_level, places_count, offer_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING id, name, description, deadline, status, min_budget, max_budget,
                   required_level, places_count, offer_id`,
        [input.name, input.description, input.deadline, input.status, input.minBudget,
         input.maxBudget, input.requiredLevel, input.placesCount, input.offerId],
      );
      for (const skillId of input.skillIds) {
        await client.query(
          "INSERT INTO offer.task_skills (task_id, skill_id) VALUES ($1, $2)",
          [rows[0].id, skillId],
        );
      }
      await client.query("COMMIT");

      const r = rows[0];
      return {
        id: r.id, offerId: r.offer_id, name: r.name, description: r.description,
        deadline: r.deadline, status: r.status,
        minBudget: Number(r.min_budget), maxBudget: Number(r.max_budget),
        requiredLevel: r.required_level, placesCount: r.places_count,
        skillIds: input.skillIds,
      };
    // tasks.repository.ts
} catch (error) {
  await client.query("ROLLBACK");
  if (isPgError(error, "23505")) throw new TaskNameTakenError();
  if (isPgError(error, "23503")) throw new UnknownSkillError();
  throw error;
}
 finally {
 client.release();
    }
  }
}