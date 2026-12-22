import { Injectable } from "@nestjs/common";
import { InvalidBudgetError, InvalidDeadlineError } from '../common/domain-error';
import { TasksRepository } from './tasks.repository';
import type { CreateTaskDto } from './dto/create-task.dto';

@Injectable()
export class TasksService {
  constructor(private readonly tasks: TasksRepository) {}

  create(delegatorId: string, offerId: string, dto: CreateTaskDto) {
    if (dto.minBudget >= dto.maxBudget) throw new InvalidBudgetError();

    const tomorrow = new Date();
    tomorrow.setUTCHours(0, 0, 0, 0);
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
    if (new Date(dto.deadline) < tomorrow) throw new InvalidDeadlineError();

    if (new Set(dto.skillIds).size !== dto.skillIds.length) throw new InvalidDeadlineError();

    return this.tasks.create({
      offerId, delegatorId,
      name: dto.name, description: dto.description, deadline: dto.deadline,
      minBudget: dto.minBudget, maxBudget: dto.maxBudget,
      requiredLevel: dto.requiredLevel, placesCount: dto.placesCount ?? 1,
      skillIds: dto.skillIds, status: dto.publish ? "published" : "draft",
    });
  }
}