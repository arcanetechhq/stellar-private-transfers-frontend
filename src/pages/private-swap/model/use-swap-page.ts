import { useState } from "react";
import {
  acceptedByMe,
  acceptSwap,
  cancelSwap,
  submitOwnLeg,
  useSwapSession,
  type SwapView,
} from "@/features/private-swap";
import { useSwapErrorText } from "./use-swap-error";
import { useSwapParty } from "./use-swap-party";

export type SwapStep =
  | "review"
  | "waitingAcceptance"
  | "waitingTakerProof"
  | "confirm"
  | "waitingMaker"
  | "taken"
  | "proving"
  | "settling"
  | "settled"
  | "cancelling"
  | "cancelled"
  | "failed";

function openStep(view: SwapView): SwapStep {
  const { session, record, acceptance } = view;
  const isMine =
    record && (record.role === "maker" || acceptedByMe(record, acceptance));
  if (!isMine) {
    return session.acceptance ? "taken" : "review";
  }
  if (record.role === "taker") {
    return session.legs.taker ? "waitingMaker" : "review";
  }
  if (!session.acceptance) {
    return "waitingAcceptance";
  }
  return session.legs.taker ? "confirm" : "waitingTakerProof";
}

function resolveStep(view: SwapView, busy: boolean): SwapStep {
  const { status } = view.session;
  if (view.settledOnChain) {
    return "settled";
  }
  if (status === "open") {
    return busy ? "proving" : openStep(view);
  }
  return status === "settled" ? "settling" : status;
}

export function useSwapPage(input: { id: string; keyHex: string }) {
  const { party, assets, assetIdByContract, ensureWalletScalar } =
    useSwapParty();
  const errorText = useSwapErrorText();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const { view, loadError, refresh } = useSwapSession({
    ...input,
    walletPublicKey: party.walletPublicKey,
    assetIdByContract,
  });

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError(undefined);
    try {
      await action();
    } catch (error_) {
      setError(errorText(error_));
    } finally {
      await refresh();
      setBusy(false);
    }
  };

  const proceed = () =>
    run(async () => {
      if (!view) {
        return;
      }
      const { offer, acceptance, record } = view;
      const role = record?.role ?? "taker";
      const assetId = assetIdByContract(
        role === "maker" ? offer.sellAsset : offer.buyAsset,
      );
      if (!assetId) {
        throw new Error("unknown_asset");
      }
      const agreed =
        record && acceptance
          ? { record, agreed: { offer, acceptance } }
          : await acceptSwap(party, { ...input, offer });
      await submitOwnLeg({
        party,
        ...agreed,
        assetId,
        scalarHex: await ensureWalletScalar(),
      });
    });

  const cancel = () =>
    run(async () => {
      if (view?.record) {
        await cancelSwap(view.record, view.session.fillId);
      }
    });

  return {
    view,
    assets,
    step: view ? resolveStep(view, busy) : undefined,
    busy,
    error: error ?? (view || !loadError ? undefined : errorText(loadError)),
    proceed,
    cancel,
  };
}
