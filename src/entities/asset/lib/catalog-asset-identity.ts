import type { AssetDto } from "../api/asset-api";
import { isStellarAddress } from "./find-catalog-asset";

export type CatalogAssetIdentity = {
  ticker: string;
  name: string;
  logoUrl: string | null | undefined;
};

export function catalogAssetIdentity(input: {
  asset: Pick<AssetDto, "assetId" | "name" | "logoUrl"> | undefined;
  identifier: string;
}): CatalogAssetIdentity {
  if (input.asset) {
    const ticker = input.asset.assetId.trim().toUpperCase();
    const name = input.asset.name.trim() || ticker;
    return { ticker, name, logoUrl: input.asset.logoUrl };
  }
  const identifier = input.identifier.trim();
  if (!identifier || isStellarAddress(identifier)) {
    return { ticker: "", name: "", logoUrl: undefined };
  }
  const ticker = identifier.toUpperCase();
  return { ticker, name: ticker, logoUrl: undefined };
}
