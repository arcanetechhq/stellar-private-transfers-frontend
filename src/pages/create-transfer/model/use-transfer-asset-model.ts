import { useMemo } from "react";
import { useAppSelector } from "@/store";
import { useGetAssetsQuery } from "@/entities/asset";
import {
  selectFinalizedAggregatesForPrivateAddress,
  withZeroAmountPrivateAssetRows,
} from "@/entities/coin";
import { selectInterestDepositHoldings } from "@/entities/interest-deposit";
import { assetsForPoolPickers } from "@/widgets/private-asset-table";
import { buildPrivateTransferAssets } from "../lib/private-transfer-asset-list";
import { useSelectedPrivateToken } from "./use-selected-private-token";
import { useTransferAmountInputs } from "./use-transfer-amount-inputs";

export function useTransferAssetModel(input: {
  senderPrivateAddress: string;
  assetIdFromUrl: string | null;
  recipientFromUrl?: string;
}) {
  const recipientFromUrl = input.recipientFromUrl ?? "";
  const aggregates = useAppSelector((state) =>
    selectFinalizedAggregatesForPrivateAddress(
      state,
      input.senderPrivateAddress || undefined,
    ),
  );
  const { data: assetCatalog } = useGetAssetsQuery();
  const interestDeposits = useAppSelector(selectInterestDepositHoldings);
  const aggregatesWithZeroAssets = useMemo(() => {
    return withZeroAmountPrivateAssetRows(aggregates, assetCatalog);
  }, [aggregates, assetCatalog]);
  const privateTransferAssets = useMemo(
    () =>
      assetsForPoolPickers({
        assets: buildPrivateTransferAssets(aggregatesWithZeroAssets, assetCatalog),
        aggregates,
        interestDeposits,
      }),
    [aggregates, aggregatesWithZeroAssets, assetCatalog, interestDeposits],
  );
  const tokenUi = useSelectedPrivateToken(
    privateTransferAssets,
    input.assetIdFromUrl,
  );
  const amountInputs = useTransferAmountInputs(
    tokenUi.selectedToken,
    recipientFromUrl,
  );
  return {
    assets: privateTransferAssets,
    tokenUi,
    amountInputs,
    selectedAsset: tokenUi.selectedToken,
  };
}
