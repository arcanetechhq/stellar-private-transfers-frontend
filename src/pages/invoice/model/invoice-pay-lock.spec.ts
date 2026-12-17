import {
  type InvoicePayLock,
  invoicePayLockOnOutcome,
  invoicePayLockOnPress,
  initialInvoicePayLock,
} from "./invoice-pay-lock";

function expectThePayLockStartsIdleBeforeTheFirstPress(): void {
  expect(initialInvoicePayLock()).toBe<InvoicePayLock>("idle");
}

function expectPressLocksTheFirstAttemptAndTheNextPressStaysLocked(): void {
  const first = invoicePayLockOnPress();
  expect(first).toBe<InvoicePayLock>("locked");
  const second = invoicePayLockOnPress();
  expect(second).toBe<InvoicePayLock>("locked");
}

function expectASuccessfulTransferKeepsThePayLockLocked(): void {
  const next = invoicePayLockOnOutcome("locked", { kind: "success" });
  expect(next).toBe<InvoicePayLock>("locked");
}

function expectAFailureBeforeASuccessfulBuildUnlocksPay(): void {
  for (const kind of ["not_built", "wallet_rejected", "network_rejected"] as const) {
    const next = invoicePayLockOnOutcome("locked", { kind });
    expect(next).toBe<InvoicePayLock>("idle");
  }
}

describe("invoice pay lock", () => {
  it(
    "starts idle before the first press",
    expectThePayLockStartsIdleBeforeTheFirstPress,
  );
  it(
    "locks on the first press and a second press cannot re-arm it",
    expectPressLocksTheFirstAttemptAndTheNextPressStaysLocked,
  );
  it(
    "stays locked after a successful transfer or deposit",
    expectASuccessfulTransferKeepsThePayLockLocked,
  );
  it(
    "unlocks when the transaction was not built, the wallet rejected it, or the network rejected it",
    expectAFailureBeforeASuccessfulBuildUnlocksPay,
  );
});
