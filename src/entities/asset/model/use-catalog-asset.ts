import { useGetAssetsQuery } from "../api/asset-api";
import type { AssetDto } from "../api/asset-api";
import {
  catalogAssetIdentity,
  type CatalogAssetIdentity,
} from "../lib/catalog-asset-identity";
import { findCatalogAsset } from "../lib/find-catalog-asset";

export function useCatalogAsset(identifier: string): AssetDto | undefined {
  const { data } = useGetAssetsQuery();
  return findCatalogAsset(data, identifier);
}

export function useCatalogAssetIdentity(
  identifier: string,
): CatalogAssetIdentity {
  return catalogAssetIdentity({
    asset: useCatalogAsset(identifier),
    identifier,
  });
}
