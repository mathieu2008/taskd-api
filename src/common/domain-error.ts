/** A business error: it knows nothing about HTTP. The filter translates it. */
export class DomainError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly extensions: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export type FieldError = { field: string; messages: string[] };

export class ValidationFailedError extends DomainError {
  constructor(fields: FieldError[]) {
    super('VALIDATION_FAILED', 'Request validation failed', { errors: fields });
  }
}

// ---------------------------------------------------------------------------
// Offers, tasks and applications (from offer-service)
// ---------------------------------------------------------------------------

export class InvalidBudgetError extends DomainError {
  constructor() { super('INVALID_BUDGET', 'Le budget minimum doit être inférieur au maximum'); }
}
export class NotDelegatorError extends DomainError {
  constructor() { super('NOT_DELEGATOR', 'Seul un délégueur peut créer une offre'); }
}
export class OfferNotFoundError extends DomainError {
  constructor() { super('OFFER_NOT_FOUND', 'Offre introuvable'); }
}
export class NotOfferOwnerError extends DomainError {
  constructor() { super('NOT_OFFER_OWNER', 'Cette offre ne vous appartient pas'); }
}
export class TooManyTasksError extends DomainError {
  constructor() { super('TOO_MANY_TASKS', 'Une offre contient 10 tâches au maximum'); }
}
export class TaskNameTakenError extends DomainError {
  constructor() { super('TASK_NAME_TAKEN', "Ce nom de tâche existe déjà dans l'offre"); }
}
export class InvalidDeadlineError extends DomainError {
  constructor() { super('INVALID_DEADLINE', 'La deadline doit être au plus tôt demain'); }
}
export class UnknownSkillError extends DomainError {
  constructor() { super('UNKNOWN_SKILL', 'Compétence inconnue'); }
}
export class TaskNotFoundError extends DomainError {
  constructor() { super('TASK_NOT_FOUND', 'Tâche introuvable'); }
}
export class TaskNotOpenError extends DomainError {
  constructor() { super('TASK_NOT_OPEN', "Cette tâche n'accepte plus de candidatures"); }
}
export class NotCollaboratorError extends DomainError {
  constructor() { super('NOT_COLLABORATOR', 'Seul un collaborateur peut postuler'); }
}
export class ProfileIncompleteError extends DomainError {
  constructor() { super('PROFILE_INCOMPLETE', 'Complétez votre profil métier et votre CV'); }
}
export class CannotApplyToOwnTaskError extends DomainError {
  constructor() { super('CANNOT_APPLY_TO_OWN_TASK', 'Vous ne pouvez pas postuler à votre propre tâche'); }
}
export class AlreadyAppliedError extends DomainError {
  constructor() { super('ALREADY_APPLIED', 'Vous avez déjà postulé à cette tâche'); }
}
export class ApplicationNotFoundError extends DomainError {
  constructor() { super('APPLICATION_NOT_FOUND', 'Candidature introuvable'); }
}
export class ApplicationAlreadyDecidedError extends DomainError {
  constructor() { super('APPLICATION_ALREADY_DECIDED', 'Cette candidature a déjà reçu une décision'); }
}
export class InvalidAmountError extends DomainError {
  constructor() { super('INVALID_AMOUNT', 'Le montant doit être compris dans le budget de la tâche'); }
}
export class NoPlacesLeftError extends DomainError {
  constructor() { super('NO_PLACES_LEFT', 'Toutes les places de cette tâche sont attribuées'); }
}
export class NotSelectedError extends DomainError {
  constructor() { super('APPLICATION_NOT_SELECTED', 'Aucune sélection en attente pour cette candidature'); }
}
export class AlreadyRespondedError extends DomainError {
  constructor() { super('ALREADY_RESPONDED', 'Vous avez déjà répondu à cette sélection'); }
}
export class SelectionExpiredError extends DomainError {
  constructor() { super('SELECTION_EXPIRED', 'Le délai de réponse de 48 heures est dépassé'); }
}
export class CannotWithdrawError extends DomainError {
  constructor() { super('CANNOT_WITHDRAW', 'Cette candidature ne peut plus être retirée'); }
}
