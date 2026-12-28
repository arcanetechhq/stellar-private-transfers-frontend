import { describe, expect, it } from "@jest/globals";
import { describeAsset } from "./describe-asset";

const ASSETS = [
  { assetId: "usdc", clientContract: "CUSDC" },
  { assetId: "gold", clientContract: "CGOLD", decimals: 2 },
];

describe("what the wallet of a member shows about a token", () => {
  it("has the code and the decimals of a known token", () => {
    expect(describeAsset(ASSETS, "CUSDC")).toEqual({
      code: "USDC",
      decimals: 7,
    });
    expect(describeAsset(ASSETS, "CGOLD")).toEqual({
      code: "GOLD",
      decimals: 2,
    });
  });

  it("does not name an unknown token", () => {
    expect(describeAsset(ASSETS, "COTHER")).toBeUndefined();
  });
});
