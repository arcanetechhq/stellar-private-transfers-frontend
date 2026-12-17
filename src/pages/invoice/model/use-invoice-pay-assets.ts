import { useMemo } from "react";
import { useAppSelector } from "@/store";
import {
  selectFinalizedAggregatesForPrivateAddress,
  withZeroAmountPrivateAssetRows,
} from "@/entities/coin";
import {
  useAssetsWithTrustlines,
  useGetAssetsQuery,
  type AssetWithTrustline,
} from "@/entities/asset";
import { buildPrivateTransferAssets } from "@/entities/asset/lib/private-asset-list";
import { amountInputToStroops } from "@/shared/lib/stellar/stroops.js";
import { ZERO_STROOPS } from "@/shared/lib/privacy-sdk/constants.js";
import { computeDepositSpendableBalanceStroops } from "@/pages/create-deposit/lib/compute-deposit-spendable-balance";

export type SelectedPayAsset = {
  assetId: string;
  clientContract: string | null;
  decimals: number | null | undefined;
  balanceStroops: bigint;
};

export function useSelectedPrivatePayAsset(input: {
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

export function useSelectedPublicPayAsset(input: {
  invoiceAsset: string;
}): SelectedPayAsset | undefined {
  const { assets } = useAssetsWithTrustlines();
  return useMemo(() => {
    const matched = assets.find(
      (asset: AssetWithTrustline) =>
        (asset.clientContract ?? "") === input.invoiceAsset,
    );
    if (!matched) {
      return;
    }
    return {
      assetId: matched.assetId,
      clientContract: matched.clientContract,
      decimals: matched.decimals,
      balanceStroops: computeDepositSpendableBalanceStroops(
        matched,
        matched.balance,
      ),
    };
  }, [assets, input.invoiceAsset]);
}
