import type { AssetWithTrustline } from "@/entities/asset";
import {
  publicPayBalancesReady,
  selectedPublicPayAssetFromTrustlines,
} from "./selected-public-pay-asset";

const USDT_SAC = "CDWWU3ZMXZTRXDOBFLFVJYA7CKEFN2ZVSRU5ALVQ5BBMGKD5GLHULIZI";
const USDT_ISSUER = "GCSKMA5YFAYJ5PTLVV3KB75CP3XQBR3Q3GHOCDHEJE2O3ERVALH62DWH";
const LOADED_PUBLIC_BALANCE_STROOPS = 48_050_000_000n;
const EMPTY_PUBLIC_BALANCE_STROOPS = 0n;

function usdtAsset(
  overrides: Partial<AssetWithTrustline> = {},
): AssetWithTrustline {
  return {
    id: 3,
    assetId: "USDT",
    name: "Tether USD",
    logoUrl: "/assets/tokens/usdt.svg",
    issuerAddress: USDT_ISSUER,
    clientContract: USDT_SAC,
    poolContracts: [],
    poolContract: "",
    mintable: true,
    mintAmount: "10000000000",
    trustlineStatus: "exists",
    balance: "4805.0000000",
    usdPrice: 1,
    ...overrides,
  };
}

function expectLoadedPublicBalanceCoversTheInvoiceAmount(): void {
  const selected = selectedPublicPayAssetFromTrustlines(
    [usdtAsset()],
    USDT_SAC,
  );
  expect(selected?.assetId).toBe("USDT");
  expect(selected?.balanceStroops).toBe(LOADED_PUBLIC_BALANCE_STROOPS);
  expect(publicPayBalancesReady([usdtAsset()], USDT_SAC)).toBe(true);
}

function expectUnfetchedPublicBalanceLooksEmptyUntilTrustlinesLoad(): void {
  const loading = usdtAsset({
    trustlineStatus: "loading",
    balance: undefined,
  });
  const selected = selectedPublicPayAssetFromTrustlines([loading], USDT_SAC);
  expect(selected?.balanceStroops).toBe(EMPTY_PUBLIC_BALANCE_STROOPS);
  expect(publicPayBalancesReady([loading], USDT_SAC)).toBe(false);
}

describe("selectedPublicPayAssetFromTrustlines", () => {
  it(
    "reads the loaded public balance for the invoice asset",
    expectLoadedPublicBalanceCoversTheInvoiceAmount,
  );
  it(
    "treats an unfetched public balance as not ready",
    expectUnfetchedPublicBalanceLooksEmptyUntilTrustlinesLoad,
  );
});
