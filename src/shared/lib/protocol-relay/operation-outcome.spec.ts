import { operationOutcome } from "./operation-outcome";

describe("operationOutcome", () => {
  it("reads a finished operation", () => {
    expect(
      operationOutcome({ phase: "succeeded", transactionHash: "tx-1" }),
    ).toEqual({ kind: "sent", txId: "tx-1" });
    expect(operationOutcome({ phase: "rejected" })).toEqual({
      kind: "notSent",
    });
    expect(
      operationOutcome({
        phase: "failed",
        relayRequestId: "request-1",
        transactionHash: "tx-1",
      }),
    ).toEqual({ kind: "notSent" });
  });

  it("trusts the relay when only the local state was not finished", () => {
    expect(
      operationOutcome({
        phase: "relay_accepted",
        relayStatus: "succeeded",
        relayRequestId: "request-1",
        transactionHash: "tx-1",
      }),
    ).toEqual({ kind: "sent", txId: "tx-1" });
  });

  it("waits while the relay can still answer", () => {
    expect(
      operationOutcome({
        phase: "settlement_timed_out",
        relayRequestId: "request-1",
      }),
    ).toEqual({ kind: "waiting" });
  });

  it("separates a lost answer from a relay that refused", () => {
    expect(
      operationOutcome({
        phase: "admission_failed",
        publicReason: "infrastructure_failed",
      }),
    ).toEqual({ kind: "unknown" });
    expect(
      operationOutcome({
        phase: "admission_failed",
        publicReason: "rate_limited",
      }),
    ).toEqual({ kind: "notSent" });
    expect(operationOutcome({ phase: "prepared" })).toEqual({
      kind: "unknown",
    });
  });
});
