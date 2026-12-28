import type { RelayRequestAccepted } from "./types.js";

const FIRST_RESEND_DELAY_MS = 1000;
const RESEND_DELAY_GROWTH = 3;
const MAX_RESENDS = 3;

// NOTE: The relay checks these before it looks for an earlier request with the same package. They do not tell if the first package was accepted.
const BUSY_REASONS = new Set([
  "rate_limited",
  "queue_at_capacity",
  "low_balance",
  "relayer_unavailable",
]);

const NO_REASON = "infrastructure_failed";

type SendAnswer =
  | { kind: "accepted"; request: RelayRequestAccepted }
  | { kind: "refused" | "busy"; error: unknown }
  | { kind: "none" };

function relayReason(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null || !("httpStatus" in error)) {
    return undefined;
  }
  return "reason" in error && typeof error.reason === "string"
    ? error.reason
    : undefined;
}

async function sendOnce(
  send: () => Promise<RelayRequestAccepted>,
): Promise<SendAnswer> {
  try {
    const request = await send();
    return request.relayRequestId
      ? { kind: "accepted", request }
      : { kind: "none" };
  } catch (error) {
    const reason = relayReason(error);
    if (!reason || reason === NO_REASON) {
      return { kind: "none" };
    }
    return { kind: BUSY_REASONS.has(reason) ? "busy" : "refused", error };
  }
}

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

// NOTE: The relay answers the same package with the same request, so a repeat never makes a second transfer. A refusal as the first answer is final and is not repeated.
export async function resendUntilAnswered(
  send: () => Promise<RelayRequestAccepted>,
  delay: (milliseconds: number) => Promise<void> = wait,
): Promise<RelayRequestAccepted> {
  let answer = await sendOnce(send);
  if (answer.kind === "busy") {
    throw answer.error;
  }
  for (let resend = 0; resend < MAX_RESENDS; resend += 1) {
    if (answer.kind === "accepted" || answer.kind === "refused") {
      break;
    }
    await delay(FIRST_RESEND_DELAY_MS * RESEND_DELAY_GROWTH ** resend);
    answer = await sendOnce(send);
  }
  if (answer.kind === "accepted") {
    return answer.request;
  }
  if (answer.kind === "refused") {
    throw answer.error;
  }
  throw new Error("The relay did not answer.");
}
