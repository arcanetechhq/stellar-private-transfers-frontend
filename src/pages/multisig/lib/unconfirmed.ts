const UNKNOWN_OUTCOME = new Set(["errors.unavailable", "errors.notConfirmed"]);

export type UnconfirmedStep = "decision" | "submission" | "proposal";

export function unconfirmedKey(
  errorKey: string | undefined,
  { step, isChecked = false }: { step: UnconfirmedStep; isChecked?: boolean },
): string | undefined {
  if (errorKey === undefined || !UNKNOWN_OUTCOME.has(errorKey)) {
    return errorKey;
  }
  return `${isChecked ? "notRecorded" : "unconfirmed"}.${step}`;
}
