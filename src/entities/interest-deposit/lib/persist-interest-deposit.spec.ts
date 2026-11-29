import { loadInterestDeposits } from "./persist-interest-deposit";

const PUBLIC_KEY = "G-WALLET";
const STORAGE_KEY = `stellar-payment-interest-deposit-v1:${PUBLIC_KEY}`;
const UNDERLYING = 10;

describe("saved Interest Deposit records", () => {
  const stored = new Map<string, string>();

  beforeEach(() => {
    stored.clear();
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem: (key: string) => stored.get(key) ?? null,
        setItem: (key: string, value: string) => {
          stored.set(key, value);
        },
      },
    });
  });

  it("keeps an xccy market that has no blend pool", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([
        {
          assetId: "usdc",
          chainIndex: 0,
          account: "G-XCCY",
          reserve: "CUSDC",
          underlying: UNDERLYING,
          protocolId: "xccy",
          marketId: "aa",
        },
      ]),
    );

    expect(loadInterestDeposits(PUBLIC_KEY)?.[0]?.marketId).toBe("aa");
  });

  it("drops a blend row that has no pool", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([
        {
          assetId: "usdc",
          chainIndex: 0,
          account: "G-BLEND",
          reserve: "CUSDC",
          underlying: UNDERLYING,
        },
      ]),
    );

    expect(loadInterestDeposits(PUBLIC_KEY)).toEqual([]);
  });
});
