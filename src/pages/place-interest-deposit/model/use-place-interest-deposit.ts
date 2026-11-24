import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";
import { useGetAssetsQuery } from "@/entities/asset";
import { selectWalletPublicKey } from "@/entities/wallet";
import { useWalletPrivateAddress } from "@/features/register-private-address/wallet-private-address-context";
import { useAppDispatch, useAppSelector, type AppDispatch } from "@/store";
import {
  blendAnnualPercent,
  blendPairsForAsset,
} from "@/shared/config/blend-placement";
import { useRequiredFeeDisplay } from "@/shared/lib/protocol-fee/use-required-fee-display";
import {
  listAfterPlacement,
  type ListedInterestDeposit,
} from "../lib/list-after-placement";
import { feeAmount, subtractDebit } from "../lib/placement-amount";
import { runPlaceInterestDeposit } from "../lib/run-place-interest-deposit";
import { usePlacementBalance } from "./use-placement-balance";

export type PlacedInterestDeposit = ListedInterestDeposit;

export function usePlaceInterestDeposit() {
  const { t: translate } = useTranslation("placement");
  const [parameters] = useSearchParams();
  const assetId = parameters.get("assetId") ?? "";
  const pairs = blendPairsForAsset(assetId);
  const selectedPool = pairs.length === 1 ? pairs[0] : undefined;
  const { data: assets } = useGetAssetsQuery();
  const asset = assets?.find((item) => item.assetId === assetId);
  const quote = usePlacementBalance(assetId);
  const [amount, setAmount] = useState("");
  const [deposits, setDeposits] = useState<PlacedInterestDeposit[]>([]);
  const [placing, setPlacing] = useState(false);
  const [failure, setFailure] = useState<string | undefined>();
  const fee = useRequiredFeeDisplay({
    kind: "withdraw",
    amount,
    feeAsset: asset?.clientContract,
    decimals: asset?.decimals,
    ticker: assetId.toUpperCase(),
  });
  const dispatch = useAppDispatch();
  const walletPublicKey = useAppSelector(selectWalletPublicKey);
  const { ensureWalletScalar } = useWalletPrivateAddress();
  const remaining = useMemo(
    () =>
      subtractDebit({
        balance: quote.balance,
        amount,
        fee: feeAmount(fee),
      }),
    [quote.balance, amount, fee],
  );

  async function place() {
    if (!selectedPool || amount.trim().length === 0 || placing) {
      return;
    }
    setPlacing(true);
    setFailure(undefined);
    quote.captureBalance();
    try {
      setDeposits(
        await placeIntoSelectedPool({
          dispatch,
          walletPublicKey: walletPublicKey ?? "",
          senderPrivateAddress: quote.privateAddress,
          spendScalarHex: await ensureWalletScalar(quote.privateAddress),
          assetId,
          amountDisplay: amount.trim(),
          blendPool: selectedPool.blendPool,
          reserve: selectedPool.reserve,
          existing: deposits,
        }),
      );
    } catch (error: unknown) {
      quote.releaseBalance();
      setFailure(
        error instanceof Error && error.message.trim().length > 0
          ? error.message
          : translate("placeFailed"),
      );
    } finally {
      setPlacing(false);
    }
  }

  return {
    assetId,
    percent: blendAnnualPercent(assetId) ?? "",
    venue: "Blend" as const,
    selectedPool,
    amount,
    setAmount,
    fee,
    balance: quote.balance,
    remaining,
    deposits,
    placing,
    failure,
    place,
  };
}

async function placeIntoSelectedPool(input: {
  dispatch: AppDispatch;
  walletPublicKey: string;
  senderPrivateAddress: string;
  spendScalarHex: string;
  assetId: string;
  amountDisplay: string;
  blendPool: string;
  reserve: string;
  existing: PlacedInterestDeposit[];
}): Promise<PlacedInterestDeposit[]> {
  const placed = await runPlaceInterestDeposit(input);
  return listAfterPlacement({
    existing: input.existing,
    placed,
    blendPool: input.blendPool,
    reserve: input.reserve,
  });
}
