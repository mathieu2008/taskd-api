import { Inject, Injectable } from "@nestjs/common";
import { Pool } from "pg";
import { PG_POOL } from '../database/database.module.js';

@Injectable()
export class SkillsRepository {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async listAll(): Promise<{ id: string; name: string }[]> {
    const { rows } = await this.pool.query(
      "SELECT id, name FROM offer.skills ORDER BY name ASC",
    );
    return rows;
  }
}