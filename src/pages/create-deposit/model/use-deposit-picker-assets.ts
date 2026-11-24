import { useMemo } from "react";
import { useAppSelector } from "@/store";
import { useAssetsWithTrustlines } from "@/entities/asset";
import { selectFinalizedAggregatesForPrivateAddress } from "@/entities/coin";
import { selectInterestDepositHoldings } from "@/entities/interest-deposit";
import { assetsForPoolPickers } from "@/widgets/private-asset-table";

export function useDepositPickerAssets(
  publicKey: string | undefined,
  privateAddress: string | undefined,
) {
  const { assets } = useAssetsWithTrustlines(publicKey);
  const interestDeposits = useAppSelector(selectInterestDepositHoldings);
  const privateAggregates = useAppSelector((state) =>
    selectFinalizedAggregatesForPrivateAddress(state, privateAddress),
  );
  return useMemo(
    () =>
      assetsForPoolPickers({
        assets,
        aggregates: privateAggregates,
        interestDeposits,
      }),
    [assets, privateAggregates, interestDeposits],
  );
}
