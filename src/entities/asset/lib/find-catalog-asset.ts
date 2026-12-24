import type { AssetDto } from "../api/asset-api";

const STELLAR_ADDRESS = /^[CG][A-Z0-9]{55}$/i;

export function isStellarAddress(value: string): boolean {
  return STELLAR_ADDRESS.test(value.trim());
}

function catalogIdentifiers(asset: AssetDto): string[] {
  return [asset.assetId, asset.clientContract, asset.issuerAddress].filter(
    (value): value is string => Boolean(value?.trim()),
  );
}

export function findCatalogAsset(
  assets: readonly AssetDto[] | undefined,
  identifier: string,
): AssetDto | undefined {
  const needle = identifier.trim().toLowerCase();
  if (!needle || !assets) {
    return undefined;
  }
  return assets.find((asset) =>
    catalogIdentifiers(asset).some(
      (value) => value.trim().toLowerCase() === needle,
    ),
  );
}
