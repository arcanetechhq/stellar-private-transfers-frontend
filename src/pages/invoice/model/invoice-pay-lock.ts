export type InvoicePayLock = "idle" | "locked";

export type InvoicePayOutcome =
  | { kind: "success" }
  | { kind: "link_presented" }
  | { kind: "not_built" }
  | { kind: "wallet_rejected" }
  | { kind: "network_rejected" };

export function initialInvoicePayLock(): InvoicePayLock {
  return "idle";
}

export function invoicePayLockOnPress(): InvoicePayLock {
  return "locked";
}

export function invoicePayLockOnOutcome(
  current: InvoicePayLock,
  outcome: InvoicePayOutcome,
): InvoicePayLock {
  if (outcome.kind === "success") {
    return current;
  }
  if (outcome.kind === "link_presented") {
    return "idle";
  }
  return "idle";
}
