import { describe, expect, it } from "@jest/globals";
import { unconfirmedKey } from "./unconfirmed";

describe("text after a failed step", () => {
  it("sends the person to the queue when the outcome is unknown", () => {
    expect(unconfirmedKey("errors.unavailable", { step: "decision" })).toBe(
      "unconfirmed.decision",
    );
    expect(unconfirmedKey("errors.notConfirmed", { step: "submission" })).toBe(
      "unconfirmed.submission",
    );
  });

  it("tells that nothing was recorded after the account is checked", () => {
    expect(
      unconfirmedKey("errors.unavailable", {
        step: "decision",
        isChecked: true,
      }),
    ).toBe("notRecorded.decision");
  });

  it("keeps a known reason", () => {
    expect(unconfirmedKey("errors.compliance", { step: "submission" })).toBe(
      "errors.compliance",
    );
    expect(unconfirmedKey(undefined, { step: "proposal" })).toBeUndefined();
  });
});
