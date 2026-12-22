import { useCallback, useEffect, useState } from "react";
import {
  addCoin,
  markCoinSpent,
  type CoinData,
  type CoinWithMetadata,
} from "@/entities/coin";
import { stroopsToDisplayAmount } from "@/shared/lib/stellar/stroops";
import { getRequiredPrivacyPoolContractId } from "@/shared/stellar/stellar-network-environment";
import { useAppDispatch, type AppDispatch } from "@/store";
import { openMessage } from "../lib/sealed-message";
import { swapApi } from "../lib/swap-api";
import { isSettledOnChain } from "../lib/swap-chain";
import { fieldHex } from "../lib/swap-fill-builder";
import { loadSwapRecord, saveSwapRecord } from "../lib/swap-records";
import {
  swapAcceptanceSchema,
  swapOfferSchema,
  type SwapAcceptance,
  type SwapOffer,
  type SwapRecord,
  type SwapSession,
  type SwapStatus,
} from "./swap-types";

const POLL_INTERVAL_MS = 2000;
const FINAL_STATUSES = new Set<SwapStatus>(["settled", "failed"]);

export type SwapView = {
  session: SwapSession;
  offer: SwapOffer;
  acceptance: SwapAcceptance | undefined;
  record: SwapRecord | undefined;
  settledOnChain: boolean;
};

type SwapSessionInput = {
  id: string;
  keyHex: string;
  walletPublicKey: string;
  assetIdByContract: (contract: string) => string | undefined;
};

async function readView(input: SwapSessionInput): Promise<SwapView> {
  const { id, keyHex, walletPublicKey } = input;
  const session = await swapApi.read(id);
  const offer = swapOfferSchema.parse(
    await openMessage({ keyHex, swapId: id, kind: "offer" }, session.offer),
  );
  const acceptance = session.acceptance
    ? swapAcceptanceSchema.parse(
        await openMessage(
          { keyHex, swapId: id, kind: "acceptance" },
          session.acceptance,
        ),
      )
    : undefined;
  const settledOnChain =
    FINAL_STATUSES.has(session.status) && session.fillId
      ? await isSettledOnChain(walletPublicKey, session.fillId)
      : false;
  return {
    session,
    offer,
    acceptance,
    record: loadSwapRecord(walletPublicKey, id),
    settledOnChain,
  };
}

function receivedCoin(
  note: CoinData,
  input: { record: SwapRecord; assetId: string; txId: string | null },
): CoinWithMetadata {
  return {
    commitmentHex: fieldHex(BigInt(note.commitment)),
    coin: note,
    privateAddress: input.record.privateAddress,
    assetId: input.assetId,
    poolContract: getRequiredPrivacyPoolContractId(),
    amountDisplay: stroopsToDisplayAmount(BigInt(note.value)),
    status: "finalized",
    ...(input.txId ? { txId: input.txId } : {}),
  };
}

function applySettlement(
  view: SwapView,
  input: SwapSessionInput & { dispatch: AppDispatch },
): SwapView {
  const { record, offer, session } = view;
  if (!view.settledOnChain || !record || record.applied) {
    return view;
  }
  const [bought, sold] =
    record.role === "maker"
      ? [offer.buyAsset, offer.sellAsset]
      : [offer.sellAsset, offer.buyAsset];
  for (const [index, note] of record.receivedNotes.entries()) {
    const assetId = input.assetIdByContract(index === 0 ? bought : sold);
    if (!assetId) {
      return view;
    }
    input.dispatch(
      addCoin(
        receivedCoin(note, { record, assetId, txId: session.transactionHash }),
      ),
    );
  }
  for (const commitment of record.spentCommitments) {
    input.dispatch(markCoinSpent(commitment));
  }
  const applied = { ...record, applied: true };
  saveSwapRecord(input.walletPublicKey, applied);
  return { ...view, record: applied };
}

export function useSwapSession(input: SwapSessionInput) {
  const { id, keyHex, walletPublicKey, assetIdByContract } = input;
  const dispatch = useAppDispatch();
  const [view, setView] = useState<SwapView | undefined>();
  const [loadError, setLoadError] = useState<string | undefined>();

  const refresh = useCallback(async () => {
    const parameters = { id, keyHex, walletPublicKey, assetIdByContract };
    try {
      const next = await readView(parameters);
      setView(applySettlement(next, { ...parameters, dispatch }));
      setLoadError(undefined);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : String(error));
    }
  }, [assetIdByContract, dispatch, id, keyHex, walletPublicKey]);

  const finished =
    view?.session.status === "cancelled" ||
    view?.session.status === "failed" ||
    view?.record?.applied === true;

  useEffect(() => {
    void refresh();
    if (finished) {
      return;
    }
    const timer = setInterval(() => void refresh(), POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [finished, refresh]);

  return { view, loadError, refresh };
}
