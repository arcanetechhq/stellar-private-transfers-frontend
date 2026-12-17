import { useMemo } from "react";
import { useAppSelector } from "@/store";
import {
  selectFinalizedAggregatesForPrivateAddress,
  withZeroAmountPrivateAssetRows,
} from "@/entities/coin";
import { useGetAssetsQuery } from "@/entities/asset";
import { buildPrivateTransferAssets } from "@/entities/asset/lib/private-asset-list";
import { amountInputToStroops } from "@/shared/lib/stellar/stroops.js";
import { ZERO_STROOPS } from "@/shared/lib/privacy-sdk/constants.js";

export type SelectedPayAsset = {
  assetId: string;
  clientContract: string | null;
  decimals: number | null | undefined;
  balanceStroops: bigint;
};

export function useSelectedPayAsset(input: {
  senderPrivateAddress: string;
  invoiceAsset: string;
}): SelectedPayAsset | undefined {
  const { data: assetCatalog } = useGetAssetsQuery();
  const aggregates = useAppSelector((state) =>
    selectFinalizedAggregatesForPrivateAddress(
      state,
      input.senderPrivateAddress || undefined,
    ),
  );
  const aggregatesWithZeros = useMemo(
    () => withZeroAmountPrivateAssetRows(aggregates, assetCatalog),
    [aggregates, assetCatalog],
  );
  const privateAssets = useMemo(
    () => buildPrivateTransferAssets(aggregatesWithZeros, assetCatalog),
    [aggregatesWithZeros, assetCatalog],
  );
  return useMemo(() => {
    const matched = privateAssets.find(
      (asset) => (asset.clientContract ?? "") === input.invoiceAsset,
    );
    if (!matched) {
      return;
    }
    return {
      assetId: matched.assetId,
      clientContract: matched.clientContract,
      decimals: matched.decimals,
      balanceStroops:
        amountInputToStroops(matched.balance ?? "0") ?? ZERO_STROOPS,
    };
  }, [privateAssets, input.invoiceAsset]);
}
