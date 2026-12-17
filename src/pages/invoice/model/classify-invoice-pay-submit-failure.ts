import type { PayInvoiceOutcome } from "./pay-invoice-from-private-balance";

export function classifyInvoicePaySubmitFailure(
  error: unknown,
): PayInvoiceOutcome {
  const message =
    error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  if (
    message.includes("user rejected") ||
    message.includes("user declined") ||
    message.includes("rejected by user") ||
    message.includes("wallet rejected")
  ) {
    return { kind: "wallet_rejected" };
  }
  if (
    message.includes("network") ||
    message.includes("horizon") ||
    message.includes("timeout")
  ) {
    return { kind: "network_rejected" };
  }
  return { kind: "not_built" };
}
