import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams } from "react-router";
import { useGetAssetsQuery } from "@/entities/asset";
import {
  addInterestDeposit,
  feeAmount,
  listedInterestDeposit,
  selectSavedInterestDeposits,
  subtractDebit,
  type ListedInterestDeposit,
} from "@/entities/interest-deposit";
import { selectWalletPublicKey } from "@/entities/wallet";
import { useWalletPrivateAddress } from "@/features/register-private-address";
import { useAppDispatch, useAppSelector, type AppDispatch } from "@/store";
import { blendPairsForAsset } from "@/shared/config/blend-placement";
import { useRequiredFeeDisplay } from "@/shared/lib/protocol-fee/use-required-fee-display";
import { failureMessage, reportFailure } from "@/shared/lib/failure";
import { listAfterPlacement } from "../lib/list-after-placement";
import { runPlaceInterestDeposit } from "../lib/run-place-interest-deposit";
import { selectedPlacementPool } from "./selected-placement-pool";
import { usePlacementBalance } from "./use-placement-balance";

export type PlacedInterestDeposit = ListedInterestDeposit;

function usePlacementDraft(assetId: string) {
  const { data: assets } = useGetAssetsQuery();
  const asset = assets?.find((item) => item.assetId === assetId);
  const quote = usePlacementBalance(assetId);
  const [amount, setAmount] = useState("");
  const fee = useRequiredFeeDisplay({
    kind: "withdraw",
    amount,
    feeAsset: asset?.clientContract,
    decimals: asset?.decimals,
    ticker: assetId.toUpperCase(),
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
  return {
    assets: assets ?? [],
    asset,
    quote,
    amount,
    setAmount,
    fee,
    remaining,
  };
}

export function usePlaceInterestDeposit() {
  const { t: translate } = useTranslation("placement");
  const navigate = useNavigate();
  const [parameters, setParameters] = useSearchParams();
  const assetId = parameters.get("assetId") ?? "";
  const selectedPool = selectedPlacementPool(blendPairsForAsset(assetId));
  const draft = usePlacementDraft(assetId);
  const saved = useAppSelector(selectSavedInterestDeposits);
  const [placing, setPlacing] = useState(false);
  const [failure, setFailure] = useState<string | undefined>();
  const dispatch = useAppDispatch();
  const walletPublicKey = useAppSelector(selectWalletPublicKey);
  const { ensureWalletScalar } = useWalletPrivateAddress();
  const existing = saved
    .filter((item) => item.assetId === assetId)
    .map(listedInterestDeposit);

  function setAssetId(nextAssetId: string) {
    const next = new URLSearchParams(parameters);
    next.set("assetId", nextAssetId);
    setParameters(next);
  }

  async function place() {
    const placed = await submitPlacement({
      selectedPool,
      amount: draft.amount,
      placing,
      deposits: existing,
      assetId,
      issuer: draft.asset?.issuerAddress ?? "",
      dispatch,
      walletPublicKey: walletPublicKey ?? "",
      privateAddress: draft.quote.privateAddress,
      ensureScalar: () => ensureWalletScalar(),
      captureBalance: draft.quote.captureBalance,
      releaseBalance: draft.quote.releaseBalance,
      setPlacing,
      setFailure,
      failedLabel: translate("placeFailed"),
    });
    if (placed) {
      navigate("/place/positions");
    }
  }

  return {
    assetId,
    assets: draft.assets,
    setAssetId,
    selectedPool,
    amount: draft.amount,
    setAmount: draft.setAmount,
    fee: draft.fee,
    balance: draft.quote.balance,
    liveBalance: draft.quote.liveBalance,
    remaining: draft.remaining,
    placing,
    failure,
    place,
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
  setPlacing: (placing: boolean) => void;
  setFailure: (failure: string | undefined) => void;
  failedLabel: string;
}): Promise<boolean> {
  if (
    !input.selectedPool ||
    input.amount.trim().length === 0 ||
    input.placing
  ) {
    return false;
  }
  input.setPlacing(true);
  input.setFailure(undefined);
  input.captureBalance();
  try {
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
    });
    return true;
  } catch (error: unknown) {
    input.releaseBalance();
    reportFailure("interest", error);
    input.setFailure(failureMessage(error, input.failedLabel));
    return false;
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
}): Promise<void> {
  const placed = await runPlaceInterestDeposit(input);
  const listed = await listAfterPlacement({
    existing: input.existing.filter(
      (deposit) => deposit.blendPool === input.blendPool,
    ),
    placed,
    blendPool: input.blendPool,
    reserve: input.reserve,
  });
  for (const deposit of listed) {
    input.dispatch(
      addInterestDeposit({
        assetId: input.assetId,
        chainIndex: deposit.chainIndex,
        account: deposit.account,
        blendPool: deposit.blendPool,
        reserve: input.reserve,
        underlying: Number(deposit.underlying),
        ...(deposit.txId ? { txId: deposit.txId } : {}),
        ...(deposit.recipient ? { recipient: deposit.recipient } : {}),
      }),
    );
  }
}
