import { InvoiceRequestError } from "@/entities/invoice";
import { isOutcomeUnknown } from "@/shared/lib/protocol-relay/outcome-unknown";

export type PayFailure =
  | "feeChanged"
  | "invalidInvoice"
  | "lowPrivateBalance"
  | "networkRejected"
  | "noAnswer"
  | "notBuilt"
  | "reservationExpired"
  | "tooManyAttempts"
  | "unavailable"
  | "walletRejected";

// NOTE: The deposit was prepared with another fee than the payer saw, so the payee would not get the exact amount.
export class FeeChangedError extends Error {
  constructor() {
    super("The fee of this payment has changed.");
    this.name = "FeeChangedError";
  }
}

const HTTP_NOT_FOUND = 404;
const HTTP_CONFLICT = 409;
const HTTP_GONE = 410;
const HTTP_TOO_MANY_REQUESTS = 429;

const WALLET_MESSAGES = [
  "user rejected",
  "user declined",
  "rejected by user",
  "wallet rejected",
];
const NETWORK_MESSAGES = ["network", "horizon", "timeout", "failed to fetch"];

function serverRefusal(error: InvoiceRequestError): PayFailure {
  if (error.reason === "fee_changed") {
    return "feeChanged";
  }
  if (error.reason === "reservation_expired") {
    return "reservationExpired";
  }
  if (error.status === HTTP_TOO_MANY_REQUESTS) {
    return "tooManyAttempts";
  }
  if ([HTTP_NOT_FOUND, HTTP_CONFLICT, HTTP_GONE].includes(error.status)) {
    return "unavailable";
  }
  return "networkRejected";
}

export function payFailure(error: unknown): PayFailure {
  if (error instanceof InvoiceRequestError) {
    return serverRefusal(error);
  }
  if (error instanceof FeeChangedError) {
    return "feeChanged";
  }
  if (isOutcomeUnknown(error)) {
    return "noAnswer";
  }
  // NOTE: The page shows a general text, so the console keeps the real reason.
  console.error("Invoice payment failed:", error);
  const message = (
    error instanceof Error ? error.message : String(error)
  ).toLowerCase();
  if (WALLET_MESSAGES.some((text) => message.includes(text))) {
    return "walletRejected";
  }
  // NOTE: The SDK spends at most two records at once, so enough money split into more of them is refused too.
  if (message.includes("enough private records")) {
    return "lowPrivateBalance";
  }
  return NETWORK_MESSAGES.some((text) => message.includes(text))
    ? "networkRejected"
    : "notBuilt";
}
