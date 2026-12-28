export const OUTCOME_UNKNOWN = "outcome_unknown";

// NOTE: The operation was sent and may still go through. This is not a failed operation: sending it again could move the money twice.
export class OutcomeUnknownError extends Error {
  readonly outcome = OUTCOME_UNKNOWN;

  constructor(message: string) {
    super(message);
    this.name = "OutcomeUnknownError";
  }
}

// NOTE: A thunk rejects with a text, not with the error itself.
export function isOutcomeUnknown(error: unknown): boolean {
  if (typeof error === "object" && error !== null && "outcome" in error) {
    return error.outcome === OUTCOME_UNKNOWN;
  }
  return error === OUTCOME_UNKNOWN;
}
