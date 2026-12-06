export type OfferStatus = "waiting" | "in_progress" | "finished";

const STARTED = ["assigned", "in_progress", "delivered", "validated", "closed", "disputed"];
const ENDED = ["closed", "cancelled"];

export function deriveOfferStatus(taskStatuses: string[]): OfferStatus {
  if (taskStatuses.length > 0 && taskStatuses.every((s) => ENDED.includes(s))) return "finished";
  if (taskStatuses.some((s) => STARTED.includes(s))) return "in_progress";
  return "waiting";
}