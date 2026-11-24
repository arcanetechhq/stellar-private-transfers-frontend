import { useMemo } from "react";
import { useAppSelector } from "@/store";
import {
  buildPrivateTransferAssets,
  useGetAssetsQuery,
} from "@/entities/asset";
import {
  selectFinalizedAggregatesForPrivateAddress,
  withZeroAmountPrivateAssetRows,
} from "@/entities/coin";
import { selectInterestDepositHoldings } from "@/entities/interest-deposit";
import { assetsForPoolPickers } from "@/widgets/private-asset-table";
import { useWithdrawalSender } from "./use-withdrawal-sender";
import { useSelectedPrivateToken } from "./use-selected-private-token";

export function useWithdrawalPrivateAssets(assetIdFromUrl: string | null) {
  const withdrawalSender = useWithdrawalSender();
  const aggregates = useAppSelector((state) =>
    selectFinalizedAggregatesForPrivateAddress(
      state,
      withdrawalSender.senderPrivateAddress || undefined,
    ),
  );
  const { data: assetCatalog } = useGetAssetsQuery();
  const interestDeposits = useAppSelector(selectInterestDepositHoldings);
  const aggregatesWithZeroAssets = useMemo(() => {
    return withZeroAmountPrivateAssetRows(aggregates, assetCatalog);
  }, [aggregates, assetCatalog]);
  const privateAssets = useMemo(
    () =>
      assetsForPoolPickers({
        assets: buildPrivateTransferAssets(aggregatesWithZeroAssets, assetCatalog),
        aggregates,
        interestDeposits,
      }),
    [aggregates, aggregatesWithZeroAssets, assetCatalog, interestDeposits],
  );
  const tokenUi = useSelectedPrivateToken(privateAssets, assetIdFromUrl);
  return { withdrawalSender, privateAssets, tokenUi };
}
