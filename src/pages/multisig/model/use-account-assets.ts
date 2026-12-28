import { useMemo } from "react";
import { useGetAssetsQuery, type AssetDto } from "@/entities/asset";

export type AssetLabel = {
  contract: string;
  ticker: string;
  name: string;
  logoUrl: string | undefined;
  dto: AssetDto | undefined;
};

export type AccountAssets = {
  list: AssetLabel[];
  describe: (contract: string) => AssetLabel;
};

const UNKNOWN_LENGTH = 6;

function labelOf(asset: AssetDto): AssetLabel[] {
  return asset.clientContract
    ? [
        {
          contract: asset.clientContract,
          ticker: asset.assetId.toUpperCase(),
          name: asset.name,
          logoUrl: asset.logoUrl ?? undefined,
          dto: asset,
        },
      ]
    : [];
}

export function useAccountAssets(): AccountAssets {
  const { data } = useGetAssetsQuery();
  return useMemo(() => {
    const list = (data ?? []).flatMap((asset) => labelOf(asset));
    const byContract = new Map(list.map((item) => [item.contract, item]));
    return {
      list,
      describe: (contract) =>
        byContract.get(contract) ?? {
          contract,
          ticker: contract.slice(0, UNKNOWN_LENGTH),
          name: contract,
          logoUrl: undefined,
          dto: undefined,
        },
    };
  }, [data]);
}
