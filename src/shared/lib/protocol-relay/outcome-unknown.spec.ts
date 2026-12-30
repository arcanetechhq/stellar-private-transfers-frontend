import {
  isOutcomeUnknown,
  OUTCOME_UNKNOWN,
  OutcomeUnknownError,
} from "./outcome-unknown";

describe("isOutcomeUnknown", () => {
  it("recognises the error and the text a thunk rejects with", () => {
    expect(isOutcomeUnknown(new OutcomeUnknownError("Not confirmed"))).toBe(
      true,
    );
    expect(isOutcomeUnknown(OUTCOME_UNKNOWN)).toBe(true);
  });

  it("does not hide a transfer that failed", () => {
    expect(isOutcomeUnknown(new Error("Transfer failed"))).toBe(false);
    expect(isOutcomeUnknown("Transfer failed")).toBe(false);
  });
});
