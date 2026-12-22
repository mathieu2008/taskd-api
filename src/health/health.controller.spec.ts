import { Test } from "@nestjs/testing";
import { describe, expect, it } from "vitest";
import { PG_POOL } from '../database/database.module.js';
import { HealthController } from './health.controller.js';

describe("TECH-01 Health check", () => {
  it("Given a reachable database, When the health route is called, Then it answers status ok", async () => {
    const fakePool = { query: async () => ({ rows: [{ one: 1 }] }) };
    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: PG_POOL, useValue: fakePool }],
    }).compile();
    const controller = moduleRef.get(HealthController);

    const result = await controller.check();

    expect(result).toEqual({ status: "ok" });
  });
});