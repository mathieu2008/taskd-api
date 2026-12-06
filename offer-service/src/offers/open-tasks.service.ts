import { BadRequestException, Injectable } from "@nestjs/common";
import { TaskNotFoundError } from "../common/domain-error.js";
import { OpenTasksRepository } from "./open-tasks.repository.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class OpenTasksService {
  constructor(private readonly tasks: OpenTasksRepository) {}

  async list(query: { q?: string; skillIds?: string; page?: number; pageSize?: number }) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 10;

    const cleaned = (query.q ?? "")
      .trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
      .replace(/[\\%_]/g, "\\$&");
    const search = cleaned.length >= 2 ? cleaned : undefined;

    const skillIds = (query.skillIds ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    if (skillIds.some((id) => !UUID.test(id))) {
      throw new BadRequestException("skillIds doit contenir des identifiants valides");
    }

    const { items, total } = await this.tasks.listOpen({ search, skillIds, page, pageSize });
    return { items, page, pageSize, total };
  }

  async get(taskId: string, viewerId: string) {
    const task = await this.tasks.findOpen(taskId, viewerId);
    if (!task) throw new TaskNotFoundError();
    return task;
  }
}