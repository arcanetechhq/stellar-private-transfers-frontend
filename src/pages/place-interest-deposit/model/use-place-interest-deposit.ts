import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";
import { useGetAssetsQuery } from "@/entities/asset";
import { selectWalletPublicKey } from "@/entities/wallet";
import { useWalletPrivateAddress } from "@/features/register-private-address";
import { useAppDispatch, useAppSelector, type AppDispatch } from "@/store";
import {
  blendAnnualPercent,
  blendPairsForAsset,
} from "@/shared/config/blend-placement";
import { useRequiredFeeDisplay } from "@/shared/lib/protocol-fee/use-required-fee-display";
import { listAfterPlacement } from "../lib/list-after-placement";
import {
  mergeListedDeposits,
  placementPageListing,
  type ListedInterestDeposit,
} from "../lib/listed-deposits";
import { feeAmount, subtractDebit } from "../lib/placement-amount";
import { runPlaceInterestDeposit } from "../lib/run-place-interest-deposit";
import { selectedPlacementPool } from "./selected-placement-pool";
import { usePlacementBalance } from "./use-placement-balance";
import { useRestoredInterestDeposits } from "./use-restored-interest-deposits";

export type PlacedInterestDeposit = ListedInterestDeposit;

export function usePlaceInterestDeposit() {
  const { t: translate } = useTranslation("placement");
  const [parameters] = useSearchParams();
  const assetId = parameters.get("assetId") ?? "";
  const pool = useChosenPlacementPool(assetId);
  const { data: assets } = useGetAssetsQuery();
  const asset = assets?.find((item) => item.assetId === assetId);
  const quote = usePlacementBalance(assetId);
  const [amount, setAmount] = useState("");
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
  const shown = useShownInterestDeposits({
    assetId,
    walletPublicKey: walletPublicKey ?? "",
    privateAddress: quote.privateAddress,
    blendPool: pool.selectedPool?.blendPool,
    ensureWalletScalar,
  });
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
    await submitPlacement({
      selectedPool: pool.selectedPool,
      amount,
      placing,
      deposits: shown.recorded,
      assetId,
      issuer: asset?.issuerAddress ?? "",
      dispatch,
      walletPublicKey: walletPublicKey ?? "",
      privateAddress: quote.privateAddress,
      ensureScalar: () => ensureWalletScalar(quote.privateAddress),
      captureBalance: quote.captureBalance,
      releaseBalance: quote.releaseBalance,
      setDeposits: shown.replaceDeposits,
      setPlacing,
      setFailure,
      failedLabel: translate("placeFailed"),
    });
  }

  return {
    assetId,
    percent: blendAnnualPercent(assetId) ?? "",
    venue: "Blend" as const,
    pairs: pool.pairs,
    selectedPool: pool.selectedPool,
    choosePool: pool.choosePool,
    amount,
    setAmount,
    fee,
    balance: quote.balance,
    liveBalance: quote.liveBalance,
    remaining,
    deposits: shown.deposits,
    returnAccounts: shown.returnAccounts,
    placing,
    failure,
    place,
    privateAddress: quote.privateAddress,
    replaceDeposits: shown.replaceDeposits,
    releaseBalance: quote.releaseBalance,
  };
}

function useShownInterestDeposits(input: {
  assetId: string;
  walletPublicKey: string;
  privateAddress: string;
  blendPool: string | undefined;
  ensureWalletScalar: (privateAddress?: string) => Promise<string>;
}) {
  const restored = useRestoredInterestDeposits(input);
  const listing = placementPageListing({
    deposits: restored.deposits,
    ...(input.blendPool ? { selectedPool: input.blendPool } : {}),
  });
  return {
    recorded: restored.deposits,
    deposits: listing.listed,
    returnAccounts: listing.returnAccounts,
    replaceDeposits: (next: PlacedInterestDeposit[]) => {
      restored.replaceDeposits(mergeListedDeposits(restored.deposits, next));
    },
  };
}

function useChosenPlacementPool(assetId: string) {
  const pairs = blendPairsForAsset(assetId);
  const [chosenPool, setChosenPool] = useState<string | undefined>();
  return {
    pairs,
    selectedPool: selectedPlacementPool(pairs, chosenPool),
    choosePool: setChosenPool,
  };
}

async function submitPlacement(input: {
  selectedPool: { blendPool: string; reserve: string } | undefined;
  amount: string;
  placing: boolean;
  deposits: PlacedInterestDeposit[];
  assetId: string;
  issuer: string;
  dispatch: AppDispatch;
  walletPublicKey: string;
  privateAddress: string;
  ensureScalar: () => Promise<string>;
  captureBalance: () => void;
  releaseBalance: () => void;
  setDeposits: (deposits: PlacedInterestDeposit[]) => void;
  setPlacing: (placing: boolean) => void;
  setFailure: (failure: string | undefined) => void;
  failedLabel: string;
}): Promise<void> {
  if (!input.selectedPool || input.amount.trim().length === 0 || input.placing) {
    return;
  }
  input.setPlacing(true);
  input.setFailure(undefined);
  input.captureBalance();
  try {
    input.setDeposits(
      await placeIntoSelectedPool({
        dispatch: input.dispatch,
        walletPublicKey: input.walletPublicKey,
        senderPrivateAddress: input.privateAddress,
        spendScalarHex: await input.ensureScalar(),
        assetId: input.assetId,
        issuer: input.issuer,
        amountDisplay: input.amount.trim(),
        blendPool: input.selectedPool.blendPool,
        reserve: input.selectedPool.reserve,
        existing: input.deposits,
      }),
    );
  } catch (error: unknown) {
    input.releaseBalance();
    input.setFailure(
      error instanceof Error && error.message.trim().length > 0
        ? error.message
        : input.failedLabel,
    );
  } finally {
    input.setPlacing(false);
  }
}

async function placeIntoSelectedPool(input: {
  dispatch: AppDispatch;
  walletPublicKey: string;
  senderPrivateAddress: string;
  spendScalarHex: string;
  assetId: string;
  issuer: string;
  amountDisplay: string;
  blendPool: string;
  reserve: string;
  existing: PlacedInterestDeposit[];
}): Promise<PlacedInterestDeposit[]> {
  const placed = await runPlaceInterestDeposit(input);
  return listAfterPlacement({
    existing: input.existing.filter(
      (deposit) => deposit.blendPool === input.blendPool,
    ),
    placed,
    blendPool: input.blendPool,
    reserve: input.reserve,
  });
}
