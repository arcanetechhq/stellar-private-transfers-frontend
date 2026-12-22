import { useState } from "react";
import { useAppSelector } from "@/store";
import {
  selectFinalizedAggregatesForPrivateAddress,
  selectFirstPrivateAddressWithFinalizedCoins,
} from "@/entities/coin";
import {
  selectDefaultNonce,
  selectOwnPrivateAddresses,
  selectPrivateAddressByNonce,
} from "@/entities/private-address";

export function usePlacementBalance(assetId: string): {
  balance: string;
  liveBalance: string;
  privateAddress: string;
  captureBalance: () => void;
  releaseBalance: () => void;
} {
  const live = usePrivateBalance(assetId);
  const [balanceBefore, setBalanceBefore] = useState<string | undefined>();
  return {
    balance: balanceBefore ?? live.balance,
    liveBalance: live.balance,
    privateAddress: live.privateAddress,
    captureBalance: () => {
      setBalanceBefore(live.balance);
    },
    releaseBalance: () => {
      setBalanceBefore(undefined);
    },
  };
}

function usePrivateBalance(assetId: string): {
  balance: string;
  privateAddress: string;
} {
  const defaultNonce = useAppSelector(selectDefaultNonce);
  const selected = useAppSelector(
    (state) =>
      selectPrivateAddressByNonce(defaultNonce ?? "")(state)?.privateAddress,
  );
  const fallback = useAppSelector((state) =>
    selectFirstPrivateAddressWithFinalizedCoins(
      state,
      selectOwnPrivateAddresses(state),
    ),
  );
  const selectedRows = useAppSelector((state) =>
    selectFinalizedAggregatesForPrivateAddress(state, selected?.trim()),
  );
  const fallbackRows = useAppSelector((state) =>
    selectFinalizedAggregatesForPrivateAddress(state, fallback),
  );
  const useSelected = selectedRows.length > 0;
  const rows = useSelected ? selectedRows : fallbackRows;
  const row = rows.find((item) => item.assetId === assetId);
  return {
    balance: row ? String(row.totalAmountDisplay) : "0",
    privateAddress: (useSelected ? selected : fallback)?.trim() ?? "",
  };
}
