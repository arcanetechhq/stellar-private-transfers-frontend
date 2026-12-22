import { summarizePrivateHero } from "./summarize-private-hero";

jest.mock("@/entities/asset", () => ({ getAssetUsdPrice: jest.fn(() => 1) }));

const OWN = "stpl1own";
const OWN_BALANCE = 60;
const SENT = 30;
const SECOND_BALANCE = 5;
const RECIPIENT = "stpl1recipient";

function note(privateAddress: string, amountDisplay: number) {
  return { status: "finalized", assetId: "EURC", amountDisplay, privateAddress };
}

describe("summarizePrivateHero", () => {
  it("leaves out the note that a transfer sent to someone else", () => {
    expect(
      summarizePrivateHero([note(OWN, OWN_BALANCE), note(RECIPIENT, SENT)], [OWN]),
    ).toEqual({ privateAssetCount: 1, totalUsdBalance: OWN_BALANCE });
  });

  it("adds up every private address of the wallet", () => {
    expect(
      summarizePrivateHero(
        [note(OWN, OWN_BALANCE), note("stpl1second", SECOND_BALANCE)],
        [OWN, "stpl1second"],
      ).totalUsdBalance,
    ).toBe(OWN_BALANCE + SECOND_BALANCE);
  });
});
