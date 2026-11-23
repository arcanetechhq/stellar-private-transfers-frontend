import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";
import { useGetAssetsQuery } from "@/entities/asset";
import { selectWalletPublicKey } from "@/entities/wallet";
import { useWalletPrivateAddress } from "@/features/register-private-address/wallet-private-address-context";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  blendAnnualPercent,
  blendPairsForAsset,
} from "@/shared/config/blend-placement";
import { useRequiredFeeDisplay } from "@/shared/lib/protocol-fee/use-required-fee-display";
import { feeAmount, fromMinor, subtractDebit } from "../lib/placement-amount";
import { runPlaceInterestDeposit } from "../lib/run-place-interest-deposit";
import { usePlacementBalance } from "./use-placement-balance";

export type PlacedInterestDeposit = {
  underlying: string;
};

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
  const [deposit, setDeposit] = useState<PlacedInterestDeposit | undefined>();
  const [placing, setPlacing] = useState(false);
  const [failure, setFailure] = useState<string | undefined>();
  const instructed = deposit?.underlying ?? amount;
  const fee = useRequiredFeeDisplay({
    kind: "withdraw",
    amount: instructed,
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
        amount: instructed,
        fee: feeAmount(fee),
      }),
    [quote.balance, instructed, fee],
  );

  async function place() {
    if (!selectedPool || amount.trim().length === 0 || deposit || placing) {
      return;
    }
    setPlacing(true);
    setFailure(undefined);
    quote.captureBalance();
    try {
      const underlying = await runPlaceInterestDeposit({
        dispatch,
        walletPublicKey: walletPublicKey ?? "",
        senderPrivateAddress: quote.privateAddress,
        spendScalarHex: await ensureWalletScalar(quote.privateAddress),
        assetId,
        amountDisplay: amount.trim(),
        blendPool: selectedPool.blendPool,
        reserve: selectedPool.reserve,
      });
      setDeposit({ underlying: fromMinor(underlying) });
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
    deposit,
    placing,
    failure,
    place,
  };
}
