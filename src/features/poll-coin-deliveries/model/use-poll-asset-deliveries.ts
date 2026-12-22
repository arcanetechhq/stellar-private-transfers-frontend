import { useEffect, useRef } from "react";
import { useAppDispatch, useAppSelector } from "@/store";
import { selectCoinItems } from "@/entities/coin";
import {
  selectIsTagsHydrated,
  selectSeenTagsForAsset,
} from "@/entities/coin-deliveries";
import { selectTransactions } from "@/entities/transaction";
import { selectWalletPublicKey } from "@/entities/wallet";
import { readPrivateDataOriginFromEnvironment } from "@/shared/stellar/read-private-data-origin";
import { pollOneAtATime } from "../lib/poll-one-at-a-time.js";
import { receiveOutputNotes } from "./receive-output-notes.js";

const POLL_INTERVAL_MS = 12_000;

export interface UsePollAssetDeliveriesParameters {
  privateAddress: string;
  recipientScalarHex: string;
  assetId: string;
  lookupAsset: string;
  poolContract: string;
  pollingEnabled?: boolean;
}

export function usePollAssetDeliveries({
  privateAddress,
  recipientScalarHex,
  assetId,
  lookupAsset,
  poolContract,
  pollingEnabled = true,
}: UsePollAssetDeliveriesParameters): void {
  const dispatch = useAppDispatch();
  const publicKey = useAppSelector(selectWalletPublicKey);
  const seenTags = useAppSelector(selectSeenTagsForAsset(assetId));
  const coinItems = useAppSelector(selectCoinItems);
  const isTagsHydrated = useAppSelector(selectIsTagsHydrated);
  const localTransactions = useAppSelector(selectTransactions);
  const origin = readPrivateDataOriginFromEnvironment();

  const canPoll =
    pollingEnabled &&
    Boolean(origin) &&
    Boolean(privateAddress) &&
    Boolean(lookupAsset) &&
    Boolean(recipientScalarHex) &&
    Boolean(publicKey) &&
    isTagsHydrated;

  const latest = useRef({ seenTags, coinItems, localTransactions });
  latest.current = { seenTags, coinItems, localTransactions };

  useEffect(() => {
    if (!canPoll || !origin || !publicKey) {
      return undefined;
    }
    return pollOneAtATime(
      () =>
        receiveOutputNotes({
          origin,
          privateAddress,
          lookupAsset,
          recipientScalarHex,
          assetId,
          poolContract,
          publicKey,
          seenTags: latest.current.seenTags,
          coinItems: latest.current.coinItems,
          localTransactionIds: latest.current.localTransactions.map(
            (transaction) => transaction.id,
          ),
          dispatch,
        }),
      POLL_INTERVAL_MS,
    );
  }, [
    canPoll,
    origin,
    publicKey,
    privateAddress,
    lookupAsset,
    recipientScalarHex,
    assetId,
    poolContract,
    dispatch,
  ]);
}
