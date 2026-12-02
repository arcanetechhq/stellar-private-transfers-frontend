import { type XccyMarketOffer } from "./offered-markets";
import { selectedXccyMarket } from "./selected-xccy-market";

const FIRST = offer("first");
const SECOND = offer("second");

describe("the selected xccy market", () => {
  it("stays empty until an asset is chosen", () => {
    expect(
      selectedXccyMarket({ assetId: "", markets: [FIRST], chosenMarketId: "" }),
    ).toBeUndefined();
  });

  it("uses the first market when the asset is known and nothing is chosen", () => {
    expect(
      selectedXccyMarket({
        assetId: "usdc",
        markets: [FIRST, SECOND],
        chosenMarketId: "",
      }),
    ).toBe(FIRST);
  });

  it("keeps an explicit choice for that asset", () => {
    expect(
      selectedXccyMarket({
        assetId: "usdc",
        markets: [FIRST, SECOND],
        chosenMarketId: "second",
      }),
    ).toBe(SECOND);
  });
});

function offer(marketId: string): XccyMarketOffer {
  return {
    assetId: "usdc",
    token: "TOKEN",
    marketId,
    name: marketId,
    feeBuffer: "1",
    quote: "1",
    termStart: "1",
    closingStart: "2",
    tick: "0",
    venue: "blend",
  };
}
