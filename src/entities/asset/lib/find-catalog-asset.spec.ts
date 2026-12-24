import type { AssetDto } from "../api/asset-api";
import { catalogAssetIdentity } from "./catalog-asset-identity";
import { findCatalogAsset, isStellarAddress } from "./find-catalog-asset";

const USDT_SAC = "CDWWU3ZMXZTRXDOBFLFVJYA7CKEFN2ZVSRU5ALVQ5BBMGKD5GLHULIZI";
const USDT_ISSUER = "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5";

const usdt: AssetDto = {
  id: 1,
  assetId: "usdt",
  name: "Tether USD",
  logoUrl: "/usdt.svg",
  issuerAddress: USDT_ISSUER,
  clientContract: USDT_SAC,
  poolContracts: ["CPOOL"],
  poolContract: "CPOOL",
  mintable: true,
  mintAmount: "100",
};

describe("findCatalogAsset", () => {
  it("matches ticker, SAC, and issuer", () => {
    expect(findCatalogAsset([usdt], "USDT")?.name).toBe("Tether USD");
    expect(findCatalogAsset([usdt], USDT_SAC)?.assetId).toBe("usdt");
    expect(findCatalogAsset([usdt], USDT_ISSUER)?.assetId).toBe("usdt");
  });
});

describe("catalogAssetIdentity", () => {
  it("shows the catalog name and never a Stellar address", () => {
    expect(
      catalogAssetIdentity({ asset: usdt, identifier: USDT_SAC }),
    ).toEqual({
      ticker: "USDT",
      name: "Tether USD",
      logoUrl: "/usdt.svg",
    });
    expect(
      catalogAssetIdentity({ asset: undefined, identifier: USDT_SAC }),
    ).toEqual({
      ticker: "",
      name: "",
      logoUrl: undefined,
    });
    expect(isStellarAddress(USDT_SAC)).toBe(true);
  });
});
