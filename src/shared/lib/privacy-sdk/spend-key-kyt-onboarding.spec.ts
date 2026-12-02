import {
  currentSpendKeyOnboarding,
  runWithSpendKeyOnboarding,
} from "./spend-key-kyt-onboarding.js";

const ONBOARDING = {
  owner: "GOWNER",
  publicKeyXHex: "11".repeat(32),
  publicKeyYHex: "22".repeat(32),
};

describe("runWithSpendKeyOnboarding", () => {
  it("exposes the onboarding only while the task runs", async () => {
    let seen: ReturnType<typeof currentSpendKeyOnboarding>;
    await runWithSpendKeyOnboarding(ONBOARDING, () => {
      seen = currentSpendKeyOnboarding();
      return Promise.resolve();
    });
    expect(seen).toEqual({
      owner: "GOWNER",
      temp_public_key_x: ONBOARDING.publicKeyXHex,
      temp_public_key_y: ONBOARDING.publicKeyYHex,
    });
    expect(currentSpendKeyOnboarding()).toBeUndefined();
  });

  it("clears the onboarding when the task fails", async () => {
    await expect(
      runWithSpendKeyOnboarding(ONBOARDING, () =>
        Promise.reject(new Error("boom")),
      ),
    ).rejects.toThrow("boom");
    expect(currentSpendKeyOnboarding()).toBeUndefined();
  });

  it("leaves the state untouched without onboarding", async () => {
    await runWithSpendKeyOnboarding(undefined, () => {
      expect(currentSpendKeyOnboarding()).toBeUndefined();
      return Promise.resolve();
    });
  });
});
