jest.mock(
  "@arcanetech/privacy-sdk-xccy",
  () => ({
    placementMarket: (read: {
      approved: boolean;
      tokenListed: boolean;
      marketListed: boolean;
      feeBuffer: bigint;
      quote: bigint;
      termStart: bigint;
      closingStart: bigint;
      ledgerTime: bigint;
    }) => {
      const open =
        read.approved &&
        read.tokenListed &&
        read.marketListed &&
        read.ledgerTime >= read.termStart &&
        read.ledgerTime < read.closingStart;
      if (!open) {
        return;
      }
      return {
        feeBuffer: read.feeBuffer.toString(),
        quote: read.quote.toString(),
        termStart: read.termStart.toString(),
        closingStart: read.closingStart.toString(),
      };
    },
  }),
  { virtual: true },
);

import { FIXED_TAKER_SQRT_PRICE_LIMIT } from "./fixed-taker-sqrt-price-limit";
import { xccyChainBook } from "./xccy-chain-book";

const WAD_BASE = 10n;
const WAD_EXPONENT = 18n;
const WAD = WAD_BASE ** WAD_EXPONENT;
const NEGATIVE_TICK = -16_095;
const SAMPLE_TICK = 15_810;
const ONE_SECOND = 1n;
const SQRT = 174_651_454_717_862_851_974_066_566_701n;
const TERM_START = 1_795_824_000n;
const TERM_END = 1_798_416_000n;

describe("a live xccy USDC book", () => {
  it("offers the pool from its term start until maturity at the current price", () => {
    expect(liveBook(TERM_START)).toEqual({
      feeBuffer: "724",
      quote: SQRT.toString(),
      termStart: TERM_START.toString(),
      closingStart: TERM_END.toString(),
      tick: "15810",
      venue: "blend",
    });
  });

  it("keeps a negative vamm tick on the offer", () => {
    expect(liveBook(TERM_START, NEGATIVE_TICK)).toMatchObject({ tick: "-16095" });
  });

  it("withholds a pool whose term has not started", () => {
    expect(liveBook(TERM_START - ONE_SECOND)).toBeUndefined();
  });

  it("sends a fixed-taker price limit above the current book", () => {
    expect(FIXED_TAKER_SQRT_PRICE_LIMIT > SQRT).toBe(true);
  });
});

function liveBook(ledgerTime: bigint, tick = SAMPLE_TICK) {
  return xccyChainBook({
    approved: true,
    feeBuffer: 724n,
    poolKey: {
      term_start_timestamp: [TERM_START * WAD],
      term_end_timestamp: [TERM_END * WAD],
    },
    vammState: [tick, [SQRT], "CWRAPPER"],
    tokenListed: true,
    marketListed: true,
    ledgerTime,
    venue: "blend",
  });
}
