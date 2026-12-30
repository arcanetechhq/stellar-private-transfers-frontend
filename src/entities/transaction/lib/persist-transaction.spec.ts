import { loadTransactionState } from "./persist-transaction";

const PUBLIC_KEY = "GME";
const SAVED = {
  id: "tx", date: "2026-12-30T08:00:00.000Z", type: "received", assetId: "XLM",
  amount: 2, counterparty: "tx", status: "failed", confirmationStatus: "none",
  disclosureStatus: "none",
};

function loadSaved(reason: string) {
  const items = [{ ...SAVED, invalidIncomingReason: reason }];
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: () => JSON.stringify(items) },
  });
  return loadTransactionState(PUBLIC_KEY)?.[0];
}

describe("saved history", () => {
  it("restores a spent payment that was saved as invalid", () => {
    const item = loadSaved("nullifier_consumed");
    expect(item?.status).toBe("completed");
    expect(item?.invalidIncomingReason).toBeUndefined();
  });

  it("keeps a payment with wrong data invalid", () => {
    const item = loadSaved("commitment_mismatch");
    expect(item?.status).toBe("failed");
    expect(item?.invalidIncomingReason).toBe("commitment_mismatch");
  });
});
