import type { XccyMarketOffer } from "@/shared/config/xccy-placement";
import { offeredMarkets } from "./offered-markets";

const NOW = 1_700_000_100;
const OPEN_FOR = 10;
const LONGER_OPEN_FOR = 20;
const ALREADY_CLOSED = 10;
const TOKEN = "CTOKEN";

describe("offered Markets", () => {
  it("keeps two open Markets of one token as separate choices", () => {
    const seven = market("seven", { closingStart: NOW + OPEN_FOR });
    const thirty = market("thirty", { closingStart: NOW + LONGER_OPEN_FOR });
    const closed = market("closed", {
      termStart: NOW - ALREADY_CLOSED,
      closingStart: NOW,
    });
    const unapproved = market("unapproved", { approved: false });

    expect(
      offeredMarkets({
        markets: [seven, thirty, closed, unapproved],
        assetId: "usdc",
        now: NOW,
      }).map((item) => item.marketId),
    ).toEqual(["seven", "thirty"]);
  });
});

function market(
  marketId: string,
  overrides: Partial<XccyMarketOffer> = {},
): XccyMarketOffer {
  return {
    assetId: "usdc",
    token: TOKEN,
    marketId,
    name: marketId,
    termStart: NOW - 1,
    closingStart: NOW + OPEN_FOR,
    tokenListed: true,
    marketListed: true,
    approved: true,
    feeBuffer: "25",
    quote: "100",
    ...overrides,
  };
}
