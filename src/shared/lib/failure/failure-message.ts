import { i18n } from "@/shared/config/i18n-instance.js";
import { failureReason } from "./failure-reason";

export function knownFailureMessage(failure: unknown): string | undefined {
  const reason = failureReason(failure);
  return reason ? i18n.t(reason, { ns: "failures" }) : undefined;
}

export function failureMessage(failure: unknown, fallback: string): string {
  const known = knownFailureMessage(failure);
  if (known) {
    return known;
  }
  const own = failure instanceof Error ? failure.message : failure;
  return typeof own === "string" && own.trim() ? own.trim() : fallback;
}
