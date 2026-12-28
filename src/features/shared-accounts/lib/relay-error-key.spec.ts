import { describe, expect, it } from "@jest/globals";
import texts from "@/shared/config/locales/en/multisig.json";
import { relayErrorKey } from "./relay-error-key";

describe("reason of a failed operation", () => {
  it.each([
    ["kyt_rejected", "errors.compliance"],
    ["settlement_timed_out", "errors.notConfirmed"],
    ["simulation_failed", "errors.refused"],
    ["low_balance", "errors.relayer"],
  ])("tells %s apart", (reason, key) => {
    expect(relayErrorKey(reason)).toBe(key);
    expect(Object.keys(texts.errors)).toContain(key.replace("errors.", ""));
  });
});
