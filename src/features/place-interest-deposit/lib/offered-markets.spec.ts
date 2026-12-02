import type { XccyMarketIdentity } from "@/shared/config/xccy-placement";
import { offeredMarkets } from "./offered-markets";

const TOKEN = "CTOKEN";

describe("offered Markets", () => {
  it("offers the LockYield book and drops a market that was not read", () => {
    const seven = identity("seven");
    const thirty = identity("thirty");
    const unread = {
      ...identity("unread"),
      feeBuffer: "0",
      quote: "100",
      tokenListed: true,
      marketListed: true,
      approved: true,
      termStart: 0,
      closingStart: 9_999_999_999_999,
    };

    expect(
      offeredMarkets({
        markets: [seven, thirty, unread],
        books: [
          book({ marketId: "seven", feeBuffer: "2500", quote: "42" }),
          book({ marketId: "thirty", feeBuffer: "1800", quote: "77" }),
        ],
        assetId: "usdc",
      }),
    ).toEqual([
      { ...seven, ...book({ marketId: "seven", feeBuffer: "2500", quote: "42" }) },
      { ...thirty, ...book({ marketId: "thirty", feeBuffer: "1800", quote: "77" }) },
    ]);
  });
});

function identity(marketId: string): XccyMarketIdentity {
  return {
    assetId: "usdc",
    token: TOKEN,
    marketId,
    name: marketId,
  };
}

function book(input: { marketId: string; feeBuffer: string; quote: string }) {
  return {
    marketId: input.marketId,
    feeBuffer: input.feeBuffer,
    quote: input.quote,
    termStart: "100",
    closingStart: "500",
    tick: "0",
    venue: "blend" as const,
  };
}
