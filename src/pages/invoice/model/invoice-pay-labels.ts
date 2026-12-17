import type { InvoicePayGate } from "./invoice-pay-gate";
import type { InvoicePayLock } from "./invoice-pay-lock";

const BLOCKED_SOURCE_LABELS: Record<string, string> = {
  not_connected: "Connect an account",
};

const BLOCKED_BALANCE_LABELS: Record<string, string> = {
  insufficient_balance: "Insufficient balance",
  unknown_asset: "Asset not held",
  quoting_fee: "Quoting fee…",
};

export function payButtonLabelFor(
  gate: InvoicePayGate,
  lock: InvoicePayLock,
): string {
  if (lock === "locked") {
    return "Paying…";
  }
  if (gate.source === "none") {
    return BLOCKED_SOURCE_LABELS[gate.reason] ?? "Pay";
  }
  if (gate.canPay === false) {
    return BLOCKED_BALANCE_LABELS[gate.reason] ?? "Pay";
  }
  return "Pay";
}

const FAILURE_MESSAGES: Record<string, string> = {
  not_built: "The payment was not built. Try again.",
  wallet_rejected: "Your wallet rejected the payment. Try again.",
  network_rejected: "The network rejected the payment. Try again.",
};

export function unlockMessage(
  kind: "not_built" | "wallet_rejected" | "network_rejected",
): string {
  return FAILURE_MESSAGES[kind];
}

export function sourceLabelFor(source: InvoicePayGate["source"]): string {
  if (source === "private") {
    return "Private balance";
  }
  if (source === "public") {
    return "Public balance";
  }
  return "No source";
}
