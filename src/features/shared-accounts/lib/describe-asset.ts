import type { AssetDto } from "@/entities/asset";

const DEFAULT_DECIMALS = 7;

type KnownAsset = Pick<AssetDto, "assetId" | "clientContract" | "decimals">;

export function describeAsset(
  assets: readonly KnownAsset[],
  contract: string,
): { code: string; decimals: number } | undefined {
  const asset = assets.find(
    ({ clientContract }) => clientContract === contract,
  );
  return asset
    ? {
        code: asset.assetId.toUpperCase(),
        decimals: asset.decimals ?? DEFAULT_DECIMALS,
      }
    : undefined;
}
