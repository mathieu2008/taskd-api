import type { Pool } from 'pg';

export type JobProfile = { id: string; title: string; rank: number };
export type AddResult =
  | { kind: 'created'; profile: JobProfile }
  | { kind: 'not_collaborator' }
  | { kind: 'limit_reached' }
  | { kind: 'duplicate' };
export type RenameResult =
  | { kind: 'updated'; profile: JobProfile }
  | { kind: 'not_found' }
  | { kind: 'duplicate' };

const UNIQUE_VIOLATION = '23505';

export class JobProfilesRepository {
  constructor(private readonly pool: Pool) {}

  async list(collaboratorId: string): Promise<JobProfile[]> {
    const { rows } = await this.pool.query<JobProfile>(
      `SELECT id, title, rank FROM identity.job_profiles
        WHERE collaborator_id = $1 ORDER BY rank ASC, created_at ASC`,
      [collaboratorId],
    );
    return rows;
  }

  async add(collaboratorId: string, title: string, maxProfiles: number): Promise<AddResult> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      // Verrou sur la ligne du collaborateur : deux ajouts simultanés ne dépassent pas la limite
      const locked = await client.query(
        'SELECT 1 FROM identity.collaborators WHERE user_id = $1 FOR UPDATE',
        [collaboratorId],
      );
      if (locked.rowCount === 0) {
        await client.query('ROLLBACK');
        return { kind: 'not_collaborator' };
      }
      const count = await client.query<{ n: number }>(
        'SELECT count(*)::int AS n FROM identity.job_profiles WHERE collaborator_id = $1',
        [collaboratorId],
      );
      if (count.rows[0]!.n >= maxProfiles) {
        await client.query('ROLLBACK');
        return { kind: 'limit_reached' };
      }
      const { rows } = await client.query<JobProfile>(
        `INSERT INTO identity.job_profiles (title, rank, collaborator_id)
         VALUES ($1,
                 (SELECT coalesce(max(rank), 0) + 1 FROM identity.job_profiles WHERE collaborator_id = $2),
                 $2)
         RETURNING id, title, rank`,
        [title, collaboratorId],
      );
      await client.query('COMMIT');
      return { kind: 'created', profile: rows[0]! };
    } catch (error) {
      await client.query('ROLLBACK');
      if ((error as { code?: string }).code === UNIQUE_VIOLATION) return { kind: 'duplicate' };
      throw error;
    } finally {
      client.release();
    }
  }

  async rename(collaboratorId: string, id: string, title: string): Promise<RenameResult> {
    try {
      const { rows } = await this.pool.query<JobProfile>(
        `UPDATE identity.job_profiles SET title = $3
          WHERE id = $1 AND collaborator_id = $2 RETURNING id, title, rank`,
        [id, collaboratorId, title],
      );
      return rows[0] ? { kind: 'updated', profile: rows[0] } : { kind: 'not_found' };
    } catch (error) {
      if ((error as { code?: string }).code === UNIQUE_VIOLATION) return { kind: 'duplicate' };
      throw error;
    }
  }

  async remove(collaboratorId: string, id: string): Promise<boolean> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const deleted = await client.query(
        'DELETE FROM identity.job_profiles WHERE id = $1 AND collaborator_id = $2',
        [id, collaboratorId],
      );
      if (deleted.rowCount === 0) {
        await client.query('ROLLBACK');
        return false;
      }
      // Renumérote 1, 2, 3… : le premier profil reste le titre affiché
      await client.query(
        `UPDATE identity.job_profiles p SET rank = r.n
           FROM (SELECT id, row_number() OVER (ORDER BY rank, created_at) AS n
                   FROM identity.job_profiles WHERE collaborator_id = $1) r
          WHERE p.id = r.id`,
        [collaboratorId],
      );
      await client.query('COMMIT');
      return true;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}