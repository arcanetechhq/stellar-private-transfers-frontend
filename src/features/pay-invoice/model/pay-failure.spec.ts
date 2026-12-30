import { InvoiceRequestError } from "@/entities/invoice";
import { FeeChangedError, payFailure } from "./pay-failure";

const HTTP_CONFLICT = 409;
const HTTP_GONE = 410;
const HTTP_TOO_MANY_REQUESTS = 429;
const HTTP_UNAVAILABLE = 503;
const NO_REASON = undefined;

describe("payFailure", () => {
  it.each([
    [new InvoiceRequestError(HTTP_CONFLICT, "fee_changed"), "feeChanged"],
    [new InvoiceRequestError(HTTP_CONFLICT, "unavailable"), "unavailable"],
    [new InvoiceRequestError(HTTP_GONE, NO_REASON), "unavailable"],
    [
      new InvoiceRequestError(HTTP_CONFLICT, "reservation_expired"),
      "reservationExpired",
    ],
    [
      new InvoiceRequestError(HTTP_TOO_MANY_REQUESTS, "too_many_attempts"),
      "tooManyAttempts",
    ],
    [
      new InvoiceRequestError(HTTP_UNAVAILABLE, "ledger_unavailable"),
      "networkRejected",
    ],
    [new FeeChangedError(), "feeChanged"],
    [new Error("User rejected the request"), "walletRejected"],
    [new Error("Failed to fetch"), "networkRejected"],
    [new Error("Proof failed"), "notBuilt"],
  ])("reads %s as %s", (error, failure) => {
    expect(payFailure(error)).toBe(failure);
  });
});
