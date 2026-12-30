import type { PendingPrivateOperation } from "./types.js";

export type OperationOutcome =
  | { kind: "sent"; txId: string }
  | { kind: "notSent" }
  | { kind: "waiting" }
  | { kind: "unknown" };

type StoredOperation = Pick<
  PendingPrivateOperation,
  "phase" | "publicReason" | "relayRequestId" | "relayStatus" | "transactionHash"
>;

const NO_ANSWER_REASON = "infrastructure_failed";
const NOT_SENT: ReadonlySet<string> = new Set([
  "rejected",
  "failed",
  "admission_failed",
]);

// NOTE: Without an answer from the relay the client does not know the request, so nobody can tell later if the operation went through.
function isUnanswered(operation: StoredOperation): boolean {
  return (
    operation.phase === "admission_failed" &&
    operation.publicReason === NO_ANSWER_REASON
  );
}

export function operationOutcome(
  operation: StoredOperation | undefined,
): OperationOutcome {
  if (!operation || isUnanswered(operation)) {
    return { kind: "unknown" };
  }
  const { phase, relayStatus, transactionHash } = operation;
  const isSent = phase === "succeeded" || relayStatus === "succeeded";
  if (isSent && transactionHash) {
    return { kind: "sent", txId: transactionHash };
  }
  if (NOT_SENT.has(phase)) {
    return { kind: "notSent" };
  }
  return { kind: operation.relayRequestId ? "waiting" : "unknown" };
}
