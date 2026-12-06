import { Injectable } from "@nestjs/common";
import { NotOfferOwnerError, OfferNotFoundError, TaskNotFoundError } from "../common/domain-error.js";
import { deriveOfferStatus } from "./offer-status.js";
import { OfferDetailsRepository } from "./offer-details.repository.js";

const OPEN_STATUSES = ["published", "selecting"];

@Injectable()
export class OfferDetailsService {
  constructor(private readonly details: OfferDetailsRepository) {}

  private async loadOwnedOffer(delegatorId: string, offerId: string) {
    const found = await this.details.findOffer(offerId);
    if (!found) throw new OfferNotFoundError();
    const { delegatorId: ownerId, ...offer } = found;
    if (ownerId !== delegatorId) throw new NotOfferOwnerError();
    return offer;
  }

  async getOffer(delegatorId: string, offerId: string) {
    const offer = await this.loadOwnedOffer(delegatorId, offerId);
    const tasks = await this.details.listTasks(offerId);
    const available = tasks.filter(
      (t) => OPEN_STATUSES.includes(t.status) && t.selectedCount < t.placesCount,
    );
    const deadlines = tasks
      .filter((t) => !["closed", "cancelled"].includes(t.status))
      .map((t) => t.deadline.getTime());

    return {
      ...offer,
      status: deriveOfferStatus(tasks.map((t) => t.status)),
      tasksCount: tasks.length,
      availableTasksCount: available.length,
      nextDeadline: deadlines.length > 0 ? new Date(Math.min(...deadlines)) : null,
      tasks,
    };
  }

  async listCandidates(delegatorId: string, offerId: string, taskId: string, includeRejected: boolean) {
    await this.loadOwnedOffer(delegatorId, offerId);
    const tasks = await this.details.listTasks(offerId);
    if (!tasks.some((t) => t.id === taskId)) throw new TaskNotFoundError();

    const candidates = await this.details.listCandidates(taskId, includeRejected);
    return candidates.map((c) => ({
      ...c,
      motivationExcerpt: c.motivationMessage ? c.motivationMessage.slice(0, 200) : null,
    }));
  }
}