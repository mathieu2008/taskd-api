import { Injectable } from "@nestjs/common";
import {
  AlreadyRespondedError, ApplicationAlreadyDecidedError, ApplicationNotFoundError,
  CannotApplyToOwnTaskError, CannotWithdrawError, InvalidAmountError, NoPlacesLeftError,
  NotCollaboratorError, NotOfferOwnerError, NotSelectedError, ProfileIncompleteError,
  SelectionExpiredError, TaskNotFoundError, TaskNotOpenError,
} from '../common/domain-error.js';
import { ApplicationsRepository } from './applications.repository.js';

type Decision = { status: "selected" | "rejected"; agreedAmount?: number; rejectionReason?: string };

export const RESPONSE_DELAY_HOURS = 48;

// Règle des 48 heures : fonction pure, testable sans base
export function isResponseOverdue(decidedAt: Date | null, now: Date): boolean {
  if (!decidedAt) return false;
  return now.getTime() - decidedAt.getTime() > RESPONSE_DELAY_HOURS * 3_600_000;
}

@Injectable()
export class ApplicationsService {
  constructor(private readonly applications: ApplicationsRepository) {}

  // Postuler (US-22)
  apply(taskId: string, collaboratorId: string, message?: string) {
    return this.applications.inTransaction(async (store) => {
      const task = await store.findTask(taskId);
      if (!task) throw new TaskNotFoundError();
      if (!["published", "selecting"].includes(task.status) || task.deadline <= new Date()) {
        throw new TaskNotOpenError();
      }
      if (task.delegatorId === collaboratorId) throw new CannotApplyToOwnTaskError();

      const profile = await store.findApplicantProfile(collaboratorId);
      if (!profile.isCollaborator) throw new NotCollaboratorError();
      if (!profile.hasJobProfile || !profile.hasCv) throw new ProfileIncompleteError();

      return store.insert(taskId, collaboratorId, message);
    });
  }

  // Accepter ou refuser une candidature (US-17)
  decide(taskId: string, collaboratorId: string, delegatorId: string, decision: Decision) {
    return this.applications.inTransaction(async (store) => {
      const task = await store.findTask(taskId);
      if (!task) throw new TaskNotFoundError();
      if (task.delegatorId !== delegatorId) throw new NotOfferOwnerError();

      const status = await store.findApplicationStatus(taskId, collaboratorId);
      if (status === null) throw new ApplicationNotFoundError();
      if (status !== "sent") throw new ApplicationAlreadyDecidedError();

      if (decision.status === "rejected") {
        return store.markRejected(taskId, collaboratorId, decision.rejectionReason);
      }

      const amount = decision.agreedAmount;
      if (amount === undefined || amount < task.minBudget || amount > task.maxBudget) {
        throw new InvalidAmountError();
      }
      const taken = await store.countSelected(taskId);
      if (taken >= task.placesCount) throw new NoPlacesLeftError();

      const record = await store.markSelected(taskId, collaboratorId, amount);
      await store.setTaskStatus(taskId, taken + 1 >= task.placesCount ? "assigned" : "selecting");
      return record;
    });
  }

  // Le collaborateur retenu accepte ou décline (US-18)
  async respond(taskId: string, collaboratorId: string, decision: "accepted" | "declined") {
    const outcome = await this.applications.inTransaction(async (store) => {
      const task = await store.findTask(taskId); // verrouille la tâche
      if (!task) throw new TaskNotFoundError();

      const application = await store.findApplication(taskId, collaboratorId);
      if (!application) throw new ApplicationNotFoundError();
      if (application.status !== "selected") throw new NotSelectedError();
      if (application.respondedAt) throw new AlreadyRespondedError();

      if (isResponseOverdue(application.decidedAt, new Date())) {
        await store.markExpired(taskId, collaboratorId);
        if (task.status === "assigned") await store.setTaskStatus(taskId, "selecting");
        return { kind: "expired" as const };
      }
      if (decision === "declined") {
        const record = await store.markDeclined(taskId, collaboratorId);
        if (task.status === "assigned") await store.setTaskStatus(taskId, "selecting");
        return { kind: "done" as const, record };
      }
      return { kind: "done" as const, record: await store.markAccepted(taskId, collaboratorId) };
    });

    // L'expiration est enregistrée (commit) avant de refuser la réponse
    if (outcome.kind === "expired") throw new SelectionExpiredError();
    return outcome.record;
  }

  // Retirer sa candidature tant qu'elle n'est pas retenue (US-22)
  withdraw(taskId: string, collaboratorId: string) {
    return this.applications.inTransaction(async (store) => {
      const application = await store.findApplication(taskId, collaboratorId);
      if (!application) throw new ApplicationNotFoundError();
      if (application.status !== "sent") throw new CannotWithdrawError();
      return store.markWithdrawn(taskId, collaboratorId);
    });
  }
}