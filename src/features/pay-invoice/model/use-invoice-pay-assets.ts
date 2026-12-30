import { useMemo } from "react";
import { useAppSelector } from "@/store";
import { selectWalletPublicKey } from "@/entities/wallet";
import {
  selectFinalizedAggregatesForPrivateAddress,
  withZeroAmountPrivateAssetRows,
} from "@/entities/coin";
import {
  buildPrivateTransferAssets,
  useAssetsWithTrustlines,
  useGetAssetsQuery,
} from "@/entities/asset";
import { amountInputToStroops } from "@/shared/lib/stellar/stroops.js";
import { ZERO_STROOPS } from "@/shared/lib/privacy-sdk/constants.js";
import {
  catalogAssetMatchesInvoice,
  publicPayBalancesReady,
  selectedPublicPayAssetFromTrustlines,
  type SelectedPayAsset,
} from "./selected-public-pay-asset";

export type { SelectedPayAsset } from "./selected-public-pay-asset";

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
    const matched = privateAssets.find((asset) =>
      catalogAssetMatchesInvoice(asset.clientContract, input.invoiceAsset),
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

export function useSelectedPublicPayAsset(input: { invoiceAsset: string }): {
  asset: SelectedPayAsset | undefined;
  balancesReady: boolean;
} {
  const publicKey = useAppSelector(selectWalletPublicKey);
  const { assets } = useAssetsWithTrustlines(publicKey);
  return useMemo(
    () => ({
      asset: selectedPublicPayAssetFromTrustlines(assets, input.invoiceAsset),
      balancesReady: publicPayBalancesReady(assets, input.invoiceAsset),
    }),
    [assets, input.invoiceAsset],
  );
}
