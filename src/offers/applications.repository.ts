import { Inject, Injectable } from "@nestjs/common";
import { Pool } from "pg";
import type { PoolClient } from "pg";
import { PG_POOL } from '../database/database.module';
import { AlreadyAppliedError } from '../common/domain-error';
import { isPgError } from '../common/pg-error';

export type TaskForApplication = {
  status: string; deadline: Date; delegatorId: string;
  minBudget: number; maxBudget: number; placesCount: number;
};
export type ApplicantProfile = { isCollaborator: boolean; hasJobProfile: boolean; hasCv: boolean };
export type ApplicationRecord = {
  collaboratorId: string; taskId: string; status: string; agreedAmount: number | null;
  appliedAt: Date; decidedAt: Date | null; rejectionReason: string | null;
  respondedAt: Date | null; withdrawnAt: Date | null;
};

// Les opérations SQL dont le service a besoin : aucune règle métier ici
export interface ApplicationsStore {
  findTask(taskId: string): Promise<TaskForApplication | null>;
  findApplicantProfile(collaboratorId: string): Promise<ApplicantProfile>;
  findApplicationStatus(taskId: string, collaboratorId: string): Promise<string | null>;
  findApplication(taskId: string, collaboratorId: string): Promise<
    { status: string; decidedAt: Date | null; respondedAt: Date | null } | null
  >;
  countSelected(taskId: string): Promise<number>;
  insert(taskId: string, collaboratorId: string, message?: string): Promise<ApplicationRecord>;
  markRejected(taskId: string, collaboratorId: string, reason?: string): Promise<ApplicationRecord>;
  markSelected(taskId: string, collaboratorId: string, amount: number): Promise<ApplicationRecord>;
  markAccepted(taskId: string, collaboratorId: string): Promise<ApplicationRecord>;
  markDeclined(taskId: string, collaboratorId: string): Promise<ApplicationRecord>;
  markExpired(taskId: string, collaboratorId: string): Promise<ApplicationRecord>;
  markWithdrawn(taskId: string, collaboratorId: string): Promise<ApplicationRecord>;
  setTaskStatus(taskId: string, status: string): Promise<void>;
}

const RECORD_COLUMNS = `collaborator_id, task_id, status, agreed_amount, applied_at, decided_at,
  rejection_reason, responded_at, withdrawn_at`;
type ApplicationRow = {
  collaborator_id: string;
  task_id: string;
  status: ApplicationRecord['status'];
  agreed_amount: string | number | null;
  applied_at: Date;
  decided_at: Date | null;
  rejection_reason: string | null;
  responded_at: Date | null;
  withdrawn_at: Date | null;
};
function toRecord(r: ApplicationRow) {
  return {
    collaboratorId: r.collaborator_id, taskId: r.task_id, status: r.status,
    agreedAmount: r.agreed_amount === null ? null : Number(r.agreed_amount),
    appliedAt: r.applied_at, decidedAt: r.decided_at, rejectionReason: r.rejection_reason,
    respondedAt: r.responded_at, withdrawnAt: r.withdrawn_at,
  };
}

class PgApplicationsStore implements ApplicationsStore {
  constructor(private readonly db: PoolClient) {}

  async findTask(taskId: string) {
    // FOR UPDATE : verrouille la tâche pour la durée de la transaction
    const { rows } = await this.db.query(
      `SELECT t.status, t.deadline, t.min_budget, t.max_budget, t.places_count, o.delegator_id
         FROM offer.tasks t JOIN offer.offers o ON o.id = t.offer_id
        WHERE t.id = $1 FOR UPDATE OF t`,
      [taskId],
    );
    if (!rows[0]) return null;
    const r = rows[0];
    return {
      status: r.status as string, deadline: new Date(r.deadline), delegatorId: r.delegator_id as string,
      minBudget: Number(r.min_budget), maxBudget: Number(r.max_budget), placesCount: r.places_count as number,
    };
  }

  async findApplicantProfile(collaboratorId: string) {
    const { rows } = await this.db.query(
      `SELECT
         EXISTS (SELECT 1 FROM identity.collaborators WHERE user_id = $1) AS is_collaborator,
         EXISTS (SELECT 1 FROM identity.job_profiles WHERE collaborator_id = $1) AS has_job_profile,
         EXISTS (SELECT 1 FROM identity.cvs WHERE collaborator_id = $1) AS has_cv`,
      [collaboratorId],
    );
    return {
      isCollaborator: rows[0].is_collaborator as boolean,
      hasJobProfile: rows[0].has_job_profile as boolean,
      hasCv: rows[0].has_cv as boolean,
    };
  }

  async findApplicationStatus(taskId: string, collaboratorId: string) {
    const { rows } = await this.db.query(
      `SELECT status FROM offer.applications WHERE task_id = $1 AND collaborator_id = $2 FOR UPDATE`,
      [taskId, collaboratorId],
    );
    return (rows[0]?.status as string | undefined) ?? null;
  }

  async findApplication(taskId: string, collaboratorId: string) {
    const { rows } = await this.db.query(
      `SELECT status, decided_at, responded_at FROM offer.applications
        WHERE task_id = $1 AND collaborator_id = $2 FOR UPDATE`,
      [taskId, collaboratorId],
    );
    const r = rows[0];
    if (!r) return null;
    return {
      status: r.status as string,
      decidedAt: r.decided_at as Date | null,
      respondedAt: r.responded_at as Date | null,
    };
  }

  async countSelected(taskId: string) {
    const { rows } = await this.db.query(
      `SELECT count(*)::int AS n FROM offer.applications WHERE task_id = $1 AND status = 'selected'`,
      [taskId],
    );
    return rows[0].n as number;
  }

  async insert(taskId: string, collaboratorId: string, message?: string) {
    try {
      const { rows } = await this.db.query(
        `INSERT INTO offer.applications (collaborator_id, task_id, motivation_message)
         VALUES ($1, $2, $3) RETURNING ${RECORD_COLUMNS}`,
        [collaboratorId, taskId, message ?? null],
      );
      return toRecord(rows[0]);
    // applications.repository.ts
} catch (error) {
  if (isPgError(error, "23505")) throw new AlreadyAppliedError(); // clé primaire (collaborateur, tâche)
  throw error;
}
  }

  async markRejected(taskId: string, collaboratorId: string, reason?: string) {
    const { rows } = await this.db.query(
      `UPDATE offer.applications
          SET status = 'rejected', decided_at = now(), rejection_reason = $3
        WHERE task_id = $1 AND collaborator_id = $2 RETURNING ${RECORD_COLUMNS}`,
      [taskId, collaboratorId, reason ?? null],
    );
    return toRecord(rows[0]);
  }

  async markSelected(taskId: string, collaboratorId: string, amount: number) {
    const { rows } = await this.db.query(
      `UPDATE offer.applications
          SET status = 'selected', decided_at = now(), agreed_amount = $3
        WHERE task_id = $1 AND collaborator_id = $2 RETURNING ${RECORD_COLUMNS}`,
      [taskId, collaboratorId, amount],
    );
    return toRecord(rows[0]);
  }

  async markAccepted(taskId: string, collaboratorId: string) {
    const { rows } = await this.db.query(
      `UPDATE offer.applications SET responded_at = now()
        WHERE task_id = $1 AND collaborator_id = $2 RETURNING ${RECORD_COLUMNS}`,
      [taskId, collaboratorId],
    );
    return toRecord(rows[0]);
  }

  async markDeclined(taskId: string, collaboratorId: string) {
    const { rows } = await this.db.query(
      `UPDATE offer.applications SET status = 'declined', responded_at = now()
        WHERE task_id = $1 AND collaborator_id = $2 RETURNING ${RECORD_COLUMNS}`,
      [taskId, collaboratorId],
    );
    return toRecord(rows[0]);
  }

  async markExpired(taskId: string, collaboratorId: string) {
    const { rows } = await this.db.query(
      `UPDATE offer.applications SET status = 'expired'
        WHERE task_id = $1 AND collaborator_id = $2 RETURNING ${RECORD_COLUMNS}`,
      [taskId, collaboratorId],
    );
    return toRecord(rows[0]);
  }

  async markWithdrawn(taskId: string, collaboratorId: string) {
    const { rows } = await this.db.query(
      `UPDATE offer.applications SET status = 'withdrawn', withdrawn_at = now()
        WHERE task_id = $1 AND collaborator_id = $2 RETURNING ${RECORD_COLUMNS}`,
      [taskId, collaboratorId],
    );
    return toRecord(rows[0]);
  }

  async setTaskStatus(taskId: string, status: string) {
    await this.db.query("UPDATE offer.tasks SET status = $2 WHERE id = $1", [taskId, status]);
  }
}

@Injectable()
export class ApplicationsRepository {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  // BEGIN / COMMIT / ROLLBACK : tout réussit ensemble ou rien n'est enregistré
  async inTransaction<T>(work: (store: ApplicationsStore) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const result = await work(new PgApplicationsStore(client));
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  // Sélections sans réponse après 48 h : passées à « expired », place libérée
  async expireOverdueSelections(): Promise<number> {
    const { rows } = await this.pool.query(
      `WITH expired AS (
         UPDATE offer.applications SET status = 'expired'
          WHERE status = 'selected' AND responded_at IS NULL
            AND decided_at < now() - interval '48 hours'
          RETURNING task_id
       ),
       reopened AS (
         UPDATE offer.tasks SET status = 'selecting'
          WHERE id IN (SELECT task_id FROM expired) AND status = 'assigned'
          RETURNING id
       )
       SELECT (SELECT count(*) FROM expired)::int AS n`,
    );
    return rows[0].n as number;
  }
}